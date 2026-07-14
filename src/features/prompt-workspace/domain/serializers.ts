import type { PromptVariable } from "./types"

export function serializeEscapedString(content: string) {
  return JSON.stringify(content)
}

function escapePythonLiteral(value: string, escapeBraces: boolean) {
  let escaped = value.replace(/\\/g, "\\\\").replace(/"""/g, '\\"""')
  if (escapeBraces) {
    escaped = escaped.replace(/\{/g, "{{").replace(/\}/g, "}}")
  }
  return escaped
}

export function serializeFString(content: string, variables: PromptVariable[]) {
  const known = new Set(variables.map((variable) => variable.name))
  const variablePattern = /@([A-Za-z_][A-Za-z0-9_]*)/g
  let result = ""
  let cursor = 0

  for (const match of content.matchAll(variablePattern)) {
    const start = match.index
    result += escapePythonLiteral(content.slice(cursor, start), true)
    const name = match[1]
    result += known.has(name)
      ? `{${name}}`
      : escapePythonLiteral(match[0], true)
    cursor = start + match[0].length
  }

  result += escapePythonLiteral(content.slice(cursor), true)
  return `f"""${result}"""`
}

export function serializeDocstring(content: string) {
  return `"""${escapePythonLiteral(content, false)}"""`
}
