import { compilePrompt } from "./compiler"
import type { PimAuthoringConfig, PimCompilerTarget } from "./pim-authoring"
import { toSegmentName } from "./validation"

export interface PimCompileDiagnostic {
  code:
    | "missing-target"
    | "invalid-segment-heading"
    | "undeclared-variable"
    | "unused-variable"
    | "missing-variable"
  severity: "error" | "warning"
  message: string
  line?: number
  variableName?: string
}

export interface PimCompileResult {
  ok: boolean
  targetName: string
  format: PimCompilerTarget["format"] | null
  output: string
  diagnostics: PimCompileDiagnostic[]
}

export interface PimRenderResult extends Omit<PimCompileResult, "output"> {
  output: string | null
}

export type PimVariableValues = Record<string, string | number | boolean | null>

interface SourceHeading {
  level: number
  label: string
  name: string
  line: number
}

interface VariableReference {
  name: string
  line: number
}

function severityDiagnostic(
  severity: "off" | "warning" | "error",
  diagnostic: Omit<PimCompileDiagnostic, "severity">
) {
  return severity === "off"
    ? []
    : ([{ ...diagnostic, severity }] satisfies PimCompileDiagnostic[])
}

function normalizeSourceLines(source: string) {
  const normalized = source.replace(/\r\n?/g, "\n")
  const trailingNewline = normalized.endsWith("\n")
  const lines = normalized.split("\n")
  if (trailingNewline) lines.pop()
  return { lines, trailingNewline }
}

function parseHeading(line: string, lineNumber: number): SourceHeading | null {
  const match = line.match(/^\s*(#{1,6})\s+(.+?)\s*$/)
  if (!match) return null
  const label = match[2]?.trim() ?? ""
  return {
    level: match[1]?.length ?? 1,
    label,
    name: toSegmentName(label),
    line: lineNumber,
  }
}

function appendTrailingNewline(lines: string[], trailingNewline: boolean) {
  const output = lines.join("\n")
  return trailingNewline ? `${output}\n` : output
}

function compileMarkdownBoundaries(
  lines: string[],
  headings: Array<SourceHeading | null>,
  target: Extract<PimCompilerTarget, { format: "markdown" }>,
  trailingNewline: boolean
) {
  const minimumLevel = Math.min(
    ...headings.flatMap((heading) => (heading ? [heading.level] : [])),
    6
  )
  const output = lines.map((line, index) => {
    const heading = headings[index]
    if (!heading?.name) return line
    const targetLevel = Math.min(
      6,
      target.headingLevel + heading.level - minimumLevel
    )
    return `${"#".repeat(targetLevel)} ${heading.label}`
  })
  return appendTrailingNewline(output, trailingNewline)
}

function compilePlainBoundaries(
  lines: string[],
  headings: Array<SourceHeading | null>,
  trailingNewline: boolean
) {
  const output = lines.filter((_, index) => !headings[index]?.name)
  return appendTrailingNewline(output, trailingNewline)
}

function compileXmlBoundaries(
  lines: string[],
  headings: Array<SourceHeading | null>,
  trailingNewline: boolean
) {
  const output: string[] = []
  const stack: SourceHeading[] = []

  lines.forEach((line, index) => {
    const heading = headings[index]
    if (!heading?.name) {
      output.push(line)
      return
    }

    while (stack.length && stack.at(-1)!.level >= heading.level) {
      output.push(`</${stack.pop()!.name}>`)
    }
    output.push(`<${heading.name}>`)
    stack.push(heading)
  })

  while (stack.length) output.push(`</${stack.pop()!.name}>`)
  return appendTrailingNewline(output, trailingNewline)
}

function compileBoundaries(
  source: string,
  target: PimCompilerTarget,
  commentPrefix: string
) {
  const withoutComments = compilePrompt(source, commentPrefix)
  const { lines, trailingNewline } = normalizeSourceLines(withoutComments)
  const headings = lines.map((line, index) => parseHeading(line, index + 1))
  const diagnostics = headings.flatMap<PimCompileDiagnostic>((heading) =>
    heading && !heading.name
      ? [
          {
            code: "invalid-segment-heading",
            severity: "error",
            message: `Heading "${heading.label}" does not produce a valid segment name.`,
            line: heading.line,
          },
        ]
      : []
  )

  let output: string
  if (target.format === "markdown") {
    output = compileMarkdownBoundaries(lines, headings, target, trailingNewline)
  } else if (target.format === "xml") {
    output = compileXmlBoundaries(lines, headings, trailingNewline)
  } else {
    output = compilePlainBoundaries(lines, headings, trailingNewline)
  }

  return { output, diagnostics }
}

export function findPimVariableReferences(
  source: string,
  commentPrefix?: string
) {
  const references: VariableReference[] = []
  const pattern = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g
  for (const match of source.matchAll(pattern)) {
    const offset = match.index ?? 0
    const lineStart = source.lastIndexOf("\n", offset - 1) + 1
    const lineEnd = source.indexOf("\n", offset)
    const line = source.slice(
      lineStart,
      lineEnd === -1 ? source.length : lineEnd
    )
    if (commentPrefix && line.trimStart().startsWith(commentPrefix)) continue
    references.push({
      name: match[1]!,
      line: source.slice(0, offset).split(/\r?\n/).length,
    })
  }
  return references
}

function variableDiagnostics(source: string, config: PimAuthoringConfig) {
  const references = findPimVariableReferences(
    source,
    config.source.commentPrefix
  )
  const referencedNames = new Set(references.map((reference) => reference.name))
  const diagnostics = references.flatMap<PimCompileDiagnostic>((reference) =>
    config.variables[reference.name]
      ? []
      : severityDiagnostic(config.policies.undeclaredVariables, {
          code: "undeclared-variable",
          message: `Variable "${reference.name}" is not available in local authoring state.`,
          line: reference.line,
          variableName: reference.name,
        })
  )

  for (const name of Object.keys(config.variables)) {
    if (referencedNames.has(name)) continue
    diagnostics.push(
      ...severityDiagnostic(config.policies.unusedVariables, {
        code: "unused-variable",
        message: `Variable "${name}" is declared but not used in this prompt.`,
        variableName: name,
      })
    )
  }
  return diagnostics
}

export function compilePimSource(
  source: string,
  config: PimAuthoringConfig,
  targetName = config.compiler.defaultTarget
): PimCompileResult {
  const target = config.compiler.targets[targetName]
  if (!target) {
    return {
      ok: false,
      targetName,
      format: null,
      output: source,
      diagnostics: [
        {
          code: "missing-target",
          severity: "error",
          message: `Compiler target "${targetName}" is not available in local authoring state.`,
        },
      ],
    }
  }

  const compiled = compileBoundaries(
    source,
    target,
    config.source.commentPrefix
  )
  const diagnostics = [
    ...compiled.diagnostics,
    ...variableDiagnostics(source, config),
  ]
  return {
    ok: !diagnostics.some((diagnostic) => diagnostic.severity === "error"),
    targetName,
    format: target.format,
    output: compiled.output,
    diagnostics,
  }
}

function hasOwnValue(values: PimVariableValues, name: string) {
  return Object.prototype.hasOwnProperty.call(values, name)
}

function hasDefaultValue(variable: PimAuthoringConfig["variables"][string]) {
  return Object.prototype.hasOwnProperty.call(variable, "default")
}

export function renderPimPrompt(
  source: string,
  config: PimAuthoringConfig,
  values: PimVariableValues,
  targetName = config.compiler.defaultTarget
): PimRenderResult {
  const compiled = compilePimSource(source, config, targetName)
  const diagnostics = [...compiled.diagnostics]
  const missing = new Set<string>()
  const rendered = compiled.output.replace(
    /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g,
    (reference, name: string) => {
      const variable = config.variables[name]
      if (!variable) return reference
      if (hasOwnValue(values, name)) return String(values[name] ?? "")
      if (hasDefaultValue(variable)) return String(variable.default ?? "")
      if (variable.required && !missing.has(name)) {
        missing.add(name)
        diagnostics.push({
          code: "missing-variable",
          severity: "error",
          message: `Required variable "${name}" has no value.`,
          variableName: name,
        })
      }
      return ""
    }
  )

  const ok = !diagnostics.some((diagnostic) => diagnostic.severity === "error")
  return {
    ok,
    targetName: compiled.targetName,
    format: compiled.format,
    output: ok ? rendered : null,
    diagnostics,
  }
}
