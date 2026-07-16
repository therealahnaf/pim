import { isMap, parseDocument, stringify } from "yaml"
import { z } from "zod"

import { validateVariableName } from "./validation"

export const PIM_SPEC_VERSION = "pim/v0.1" as const
export const PIM_CONFIG_FILE = "pim.yaml" as const
export const PIM_PROMPT_EXTENSION = ".prompt.md" as const

export const PIM_BUILT_IN_SHORTCUTS = {
  important: "IMPORTANT. The following instruction is a MUST:",
  never: "DO NOT at any cost do the following:",
  always: "ALWAYS DO the following:",
} as const

const PIM_NAME_PATTERN = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/
const scalarSchema = z.union([z.string(), z.number(), z.boolean(), z.null()])
const severitySchema = z.enum(["off", "warning", "error"])

const portableDirectorySchema = z
  .string()
  .min(1)
  .refine(isSafeRelativePimPath, "Use a relative path inside the workspace.")

const promptPathSchema = portableDirectorySchema.refine(
  (path) => path.endsWith(PIM_PROMPT_EXTENSION),
  `Prompt mappings must target ${PIM_PROMPT_EXTENSION} files.`
)

const variableSchema = z.object({
  description: z.string().trim().min(1).optional(),
  required: z.boolean().default(false),
  requestSpecific: z.boolean().default(false),
  default: scalarSchema.optional(),
})

const segmentSchema = z.object({
  label: z.string().trim().min(1).optional(),
  requestSpecific: z.boolean().default(false),
})

const compilerTargetSchema = z.discriminatedUnion("format", [
  z.object({
    format: z.literal("markdown"),
    headingLevel: z.number().int().min(1).max(6).default(2),
  }),
  z.object({ format: z.literal("xml") }),
  z.object({ format: z.literal("plain") }),
])

const configSchema = z.object({
  spec: z.literal(PIM_SPEC_VERSION),
  workspace: z.object({
    name: z.string().regex(PIM_NAME_PATTERN, "Use a lowercase workspace name."),
    description: z.string().trim().min(1).optional(),
    promptDirectory: portableDirectorySchema.default("prompts"),
    outputDirectory: portableDirectorySchema.default("dist"),
  }),
  source: z
    .object({
      extension: z.literal(PIM_PROMPT_EXTENSION).default(PIM_PROMPT_EXTENSION),
      segmentSyntax: z
        .literal("markdown-headings")
        .default("markdown-headings"),
      variableSyntax: z.literal("double-curly").default("double-curly"),
      commentPrefix: z.string().min(1).max(8).regex(/^\S+$/).default("//"),
    })
    .prefault({}),
  agents: z
    .record(z.string().regex(PIM_NAME_PATTERN), promptPathSchema)
    .prefault({}),
  prompts: z
    .record(z.string().regex(PIM_NAME_PATTERN), promptPathSchema)
    .prefault({}),
  segments: z
    .record(z.string().regex(PIM_NAME_PATTERN), segmentSchema)
    .default({}),
  variables: z.record(z.string(), variableSchema).default({}),
  shortcuts: z
    .record(z.string().regex(PIM_NAME_PATTERN), z.string().trim().min(1))
    .default({}),
  compiler: z
    .object({
      defaultTarget: z.string().regex(PIM_NAME_PATTERN).default("markdown"),
      targets: z
        .record(z.string().regex(PIM_NAME_PATTERN), compilerTargetSchema)
        .default({
          markdown: { format: "markdown", headingLevel: 2 },
          xml: { format: "xml" },
          plain: { format: "plain" },
        }),
    })
    .prefault({}),
  policies: z
    .object({
      undeclaredVariables: severitySchema.default("error"),
      unusedVariables: severitySchema.default("warning"),
      emptySegments: severitySchema.default("warning"),
      duplicateInstructions: severitySchema.default("warning"),
      staticBeforeRequestSpecific: severitySchema.default("warning"),
    })
    .prefault({}),
})

export type PimConfig = z.infer<typeof configSchema>
export type PimVariable = PimConfig["variables"][string]
export type PimCompilerTarget = PimConfig["compiler"]["targets"][string]
export type PimMappingKind = "agents" | "prompts"

export interface PimConfigDiagnostic {
  code:
    | "invalid-yaml"
    | "invalid-config"
    | "invalid-variable"
    | "missing-compiler-target"
    | "unknown-field"
  severity: "error" | "warning"
  path: string
  message: string
}

export type ParsePimConfigResult =
  | {
      ok: true
      config: PimConfig
      diagnostics: PimConfigDiagnostic[]
    }
  | {
      ok: false
      diagnostics: PimConfigDiagnostic[]
    }

export interface ResolvedPimMapping {
  kind: PimMappingKind
  name: string
  configuredPath: string
  workspacePath: string
}

type UnknownRecord = Record<string, unknown>

const ALLOWED_KEYS = {
  root: new Set([
    "spec",
    "workspace",
    "source",
    "agents",
    "prompts",
    "segments",
    "variables",
    "shortcuts",
    "compiler",
    "policies",
  ]),
  workspace: new Set([
    "name",
    "description",
    "promptDirectory",
    "outputDirectory",
  ]),
  source: new Set([
    "extension",
    "segmentSyntax",
    "variableSyntax",
    "commentPrefix",
  ]),
  variable: new Set(["description", "required", "requestSpecific", "default"]),
  segment: new Set(["label", "requestSpecific"]),
  compiler: new Set(["defaultTarget", "targets"]),
  target: new Set(["format", "headingLevel"]),
  policies: new Set([
    "undeclaredVariables",
    "unusedVariables",
    "emptySegments",
    "duplicateInstructions",
    "staticBeforeRequestSpecific",
  ]),
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function diagnosticPath(path: PropertyKey[]) {
  if (!path.length) return "$"
  return path.reduce<string>((result, part) => {
    if (typeof part === "number") return `${result}[${part}]`
    return result === "$" ? `$.${String(part)}` : `${result}.${String(part)}`
  }, "$")
}

function unknownKeyDiagnostics(
  value: unknown,
  allowed: Set<string>,
  path: string
) {
  if (!isRecord(value)) return []
  return Object.keys(value)
    .filter((key) => !allowed.has(key))
    .map<PimConfigDiagnostic>((key) => ({
      code: "unknown-field",
      severity: "warning",
      path: `${path}.${key}`,
      message: `Unknown PIM field "${key}" will be ignored.`,
    }))
}

function collectUnknownFieldDiagnostics(value: unknown) {
  if (!isRecord(value)) return []
  const diagnostics = unknownKeyDiagnostics(value, ALLOWED_KEYS.root, "$")
  diagnostics.push(
    ...unknownKeyDiagnostics(
      value.workspace,
      ALLOWED_KEYS.workspace,
      "$.workspace"
    ),
    ...unknownKeyDiagnostics(value.source, ALLOWED_KEYS.source, "$.source"),
    ...unknownKeyDiagnostics(
      value.compiler,
      ALLOWED_KEYS.compiler,
      "$.compiler"
    ),
    ...unknownKeyDiagnostics(
      value.policies,
      ALLOWED_KEYS.policies,
      "$.policies"
    )
  )

  if (isRecord(value.variables)) {
    for (const [name, variable] of Object.entries(value.variables)) {
      diagnostics.push(
        ...unknownKeyDiagnostics(
          variable,
          ALLOWED_KEYS.variable,
          `$.variables.${name}`
        )
      )
    }
  }

  if (isRecord(value.segments)) {
    for (const [name, segment] of Object.entries(value.segments)) {
      diagnostics.push(
        ...unknownKeyDiagnostics(
          segment,
          ALLOWED_KEYS.segment,
          `$.segments.${name}`
        )
      )
    }
  }

  if (isRecord(value.compiler) && isRecord(value.compiler.targets)) {
    for (const [name, target] of Object.entries(value.compiler.targets)) {
      diagnostics.push(
        ...unknownKeyDiagnostics(
          target,
          ALLOWED_KEYS.target,
          `$.compiler.targets.${name}`
        )
      )
    }
  }

  return diagnostics
}

function semanticDiagnostics(config: PimConfig) {
  const diagnostics: PimConfigDiagnostic[] = []

  for (const name of Object.keys(config.variables)) {
    const message = validateVariableName(name)
    if (message) {
      diagnostics.push({
        code: "invalid-variable",
        severity: "error",
        path: `$.variables.${name}`,
        message,
      })
    }
  }

  if (!config.compiler.targets[config.compiler.defaultTarget]) {
    diagnostics.push({
      code: "missing-compiler-target",
      severity: "error",
      path: "$.compiler.defaultTarget",
      message: `Compiler target "${config.compiler.defaultTarget}" is not declared.`,
    })
  }

  return diagnostics
}

function rawVariableDiagnostics(value: unknown) {
  if (!isRecord(value) || !isRecord(value.variables)) return []
  return Object.keys(value.variables).flatMap<PimConfigDiagnostic>((name) => {
    const message = validateVariableName(name)
    return message
      ? [
          {
            code: "invalid-variable",
            severity: "error",
            path: `$.variables.${name}`,
            message,
          },
        ]
      : []
  })
}

export function isSafeRelativePimPath(path: string) {
  if (!path || path.includes("\\") || path.startsWith("/")) return false
  if (/^[A-Za-z]:/.test(path) || path.includes("\0")) return false
  const parts = path.split("/")
  return parts.every((part) => part !== "" && part !== "." && part !== "..")
}

export function isValidPimName(name: string) {
  return PIM_NAME_PATTERN.test(name)
}

export function parsePimConfig(source: string): ParsePimConfigResult {
  const document = parseDocument(source, {
    merge: false,
    uniqueKeys: true,
  })

  if (document.errors.length) {
    return {
      ok: false,
      diagnostics: document.errors.map((error) => ({
        code: "invalid-yaml",
        severity: "error",
        path: "$",
        message: error.message,
      })),
    }
  }

  if (!isMap(document.contents)) {
    return {
      ok: false,
      diagnostics: [
        {
          code: "invalid-config",
          severity: "error",
          path: "$",
          message: "pim.yaml must contain a YAML mapping.",
        },
      ],
    }
  }

  let value: unknown
  try {
    value = document.toJS({ maxAliasCount: 100 })
  } catch (error) {
    return {
      ok: false,
      diagnostics: [
        {
          code: "invalid-yaml",
          severity: "error",
          path: "$",
          message:
            error instanceof Error ? error.message : "Unable to read pim.yaml.",
        },
      ],
    }
  }

  const unknownFields = collectUnknownFieldDiagnostics(value)
  const invalidVariables = rawVariableDiagnostics(value)
  const parsed = configSchema.safeParse(value)
  if (!parsed.success) {
    return {
      ok: false,
      diagnostics: [
        ...unknownFields,
        ...invalidVariables,
        ...parsed.error.issues.map<PimConfigDiagnostic>((issue) => ({
          code: "invalid-config",
          severity: "error",
          path: diagnosticPath(issue.path),
          message: issue.message,
        })),
      ],
    }
  }

  const diagnostics = [...unknownFields, ...semanticDiagnostics(parsed.data)]
  if (diagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    return { ok: false, diagnostics }
  }

  return { ok: true, config: parsed.data, diagnostics }
}

export function createDefaultPimConfig(name = "untitled"): PimConfig {
  const parsed = configSchema.parse({
    spec: PIM_SPEC_VERSION,
    workspace: { name },
    shortcuts: PIM_BUILT_IN_SHORTCUTS,
  })
  return parsed
}

export function serializePimConfig(config: PimConfig) {
  return stringify(config, {
    indent: 2,
    lineWidth: 0,
    sortMapEntries: false,
  })
}

function joinPortablePath(...parts: string[]) {
  return parts
    .flatMap((part) => part.split("/"))
    .filter(Boolean)
    .join("/")
}

export function resolvePimMapping(
  config: PimConfig,
  kind: PimMappingKind,
  name: string
): ResolvedPimMapping | null {
  const configuredPath = config[kind][name]
  if (!configuredPath || !isSafeRelativePimPath(configuredPath)) return null
  return {
    kind,
    name,
    configuredPath,
    workspacePath: joinPortablePath(
      config.workspace.promptDirectory,
      configuredPath
    ),
  }
}

export function findPimMappingsForPath(
  config: PimConfig,
  workspacePath: string
) {
  return (["agents", "prompts"] as const).flatMap((kind) =>
    Object.keys(config[kind])
      .map((name) => resolvePimMapping(config, kind, name))
      .filter(
        (mapping): mapping is ResolvedPimMapping =>
          mapping !== null && mapping.workspacePath === workspacePath
      )
  )
}
