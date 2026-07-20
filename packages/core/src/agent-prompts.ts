import type { PimConfig } from "./pim-config"

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

const AGENT_NAME = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/
const VARIABLE_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/
const ASCII_WHITESPACE = new Set([" ", "\t", "\n", "\r", "\f", "\v"])
const PYTHON_KEYWORDS = new Set([
  "False",
  "None",
  "True",
  "and",
  "as",
  "assert",
  "async",
  "await",
  "break",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "nonlocal",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "try",
  "while",
  "with",
  "yield",
])

interface Placeholder {
  start: number
  end: number
  name: string
  escaped: boolean
  literal: string
}

export class PimTemplateSyntaxError extends Error {
  readonly line: number
  readonly column: number

  constructor(message: string, line: number, column: number) {
    super(`${message} (line ${line}, column ${column})`)
    this.name = "PimTemplateSyntaxError"
    this.line = line
    this.column = column
  }
}

export class PimVariableMismatchError extends Error {
  readonly missing: string[]
  readonly extra: string[]

  constructor(missing: Iterable<string>, extra: Iterable<string>) {
    const sortedMissing = [...missing].sort()
    const sortedExtra = [...extra].sort()
    const details = [
      sortedMissing.length ? `missing: ${sortedMissing.join(", ")}` : null,
      sortedExtra.length ? `unexpected: ${sortedExtra.join(", ")}` : null,
    ].filter(Boolean)
    super(`Variable mismatch (${details.join("; ")}).`)
    this.name = "PimVariableMismatchError"
    this.missing = sortedMissing
    this.extra = sortedExtra
  }
}

export class PimVariableSerializationError extends Error {
  readonly variable: string

  constructor(variable: string, message: string) {
    super(`Cannot serialize variable "${variable}": ${message}`)
    this.name = "PimVariableSerializationError"
    this.variable = variable
  }
}

function lineColumn(source: string, offset: number) {
  let line = 1
  let column = 1
  for (let index = 0; index < offset; index += 1) {
    if (source[index] === "\r") {
      line += 1
      column = 1
      if (source[index + 1] === "\n" && index + 1 < offset) index += 1
    } else if (source[index] === "\n") {
      line += 1
      column = 1
    } else {
      column += 1
    }
  }
  return { line, column }
}

function trimAsciiWhitespace(value: string) {
  let start = 0
  let end = value.length
  while (start < end && ASCII_WHITESPACE.has(value[start]!)) start += 1
  while (end > start && ASCII_WHITESPACE.has(value[end - 1]!)) end -= 1
  return value.slice(start, end)
}

function parsePlaceholders(source: string) {
  const placeholders: Placeholder[] = []
  let index = 0
  while (index < source.length) {
    const escaped = source.startsWith("\\{{", index)
    const openingLength = escaped ? 3 : 2
    if (!escaped && !source.startsWith("{{", index)) {
      index += 1
      continue
    }

    const openingOffset = index + (escaped ? 1 : 0)
    const closing = source.indexOf("}}", index + openingLength)
    const position = lineColumn(source, openingOffset)
    if (closing === -1) {
      throw new PimTemplateSyntaxError(
        "Unclosed placeholder.",
        position.line,
        position.column
      )
    }

    const name = trimAsciiWhitespace(
      source.slice(index + openingLength, closing)
    )
    if (!VARIABLE_NAME.test(name) || PYTHON_KEYWORDS.has(name)) {
      throw new PimTemplateSyntaxError(
        `Invalid portable variable name "${name}".`,
        position.line,
        position.column
      )
    }

    const end = closing + 2
    placeholders.push({
      start: index,
      end,
      name,
      escaped,
      literal: source.slice(openingOffset, end),
    })
    index = end
  }
  return placeholders
}

export function isValidAgentId(agentId: string) {
  return AGENT_NAME.test(agentId)
}

export function resolveAgentPromptPath(config: PimConfig, agentId: string) {
  return config.agents[agentId] ?? null
}

export function agentIdsFromPromptPath(
  config: PimConfig,
  workspacePath: string
) {
  return Object.entries(config.agents)
    .filter(([, path]) => path === workspacePath)
    .map(([name]) => name)
    .sort()
}

export function referencedPromptVariables(source: string) {
  return [
    ...new Set(
      parsePlaceholders(source)
        .filter((placeholder) => !placeholder.escaped)
        .map((placeholder) => placeholder.name)
    ),
  ].sort()
}

function validateJsonValue(
  value: unknown,
  activeContainers: Set<object>
): void {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error("NaN and infinity are not supported.")
    }
    return
  }
  if (Array.isArray(value)) {
    if (activeContainers.has(value)) {
      throw new Error("Cyclic arrays are not supported.")
    }
    activeContainers.add(value)
    try {
      for (const item of value) validateJsonValue(item, activeContainers)
    } finally {
      activeContainers.delete(value)
    }
    return
  }
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value)
    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error(
        `Unsupported value type ${value.constructor?.name ?? "object"}.`
      )
    }
    if (activeContainers.has(value)) {
      throw new Error("Cyclic objects are not supported.")
    }
    activeContainers.add(value)
    try {
      for (const item of Object.values(value)) {
        validateJsonValue(item, activeContainers)
      }
    } finally {
      activeContainers.delete(value)
    }
    return
  }
  throw new Error(`Unsupported value type ${typeof value}.`)
}

function sortJsonValue(value: JsonValue): JsonValue {
  if (Array.isArray(value)) return value.map(sortJsonValue)
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort(compareUnicodeCodePoints)
        .map((key) => [key, sortJsonValue(value[key]!)])
    )
  }
  return value
}

function compareUnicodeCodePoints(left: string, right: string) {
  const leftPoints = [...left].map((item) => item.codePointAt(0)!)
  const rightPoints = [...right].map((item) => item.codePointAt(0)!)
  const length = Math.min(leftPoints.length, rightPoints.length)
  for (let index = 0; index < length; index += 1) {
    const difference = leftPoints[index]! - rightPoints[index]!
    if (difference) return difference
  }
  return leftPoints.length - rightPoints.length
}

function serializeValue(name: string, value: JsonValue) {
  if (typeof value === "string") return value
  try {
    validateJsonValue(value, new Set())
    return JSON.stringify(sortJsonValue(value))
  } catch (error) {
    throw new PimVariableSerializationError(
      name,
      error instanceof Error ? error.message : "Unsupported JSON value."
    )
  }
}

export function renderPromptString(
  source: string,
  values: Record<string, JsonValue>
) {
  const placeholders = parsePlaceholders(source)
  const required = new Set(
    placeholders
      .filter((placeholder) => !placeholder.escaped)
      .map((placeholder) => placeholder.name)
  )
  const supplied = new Set(Object.keys(values))
  const missing = [...required].filter((name) => !supplied.has(name))
  const extra = [...supplied].filter((name) => !required.has(name))
  if (missing.length || extra.length) {
    throw new PimVariableMismatchError(missing, extra)
  }

  const serialized = new Map(
    [...required].map((name) => [name, serializeValue(name, values[name]!)])
  )
  const output: string[] = []
  let cursor = 0
  for (const placeholder of placeholders) {
    output.push(source.slice(cursor, placeholder.start))
    output.push(
      placeholder.escaped
        ? placeholder.literal
        : serialized.get(placeholder.name)!
    )
    cursor = placeholder.end
  }
  output.push(source.slice(cursor))
  return output.join("")
}
