const SEGMENT_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_-]*$/
const VARIABLE_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/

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
  "match",
  "case",
  "_",
])

export function isValidSegmentName(name: string) {
  return SEGMENT_NAME_PATTERN.test(name)
}

export function toSegmentName(label: string) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^[_-]+|[_-]+$/g, "")
}

export function validateVariableName(
  name: string,
  existingNames: string[] = []
) {
  if (!name) return "Variable name is required."
  if (!VARIABLE_NAME_PATTERN.test(name)) {
    return "Use a Python identifier: letters, numbers, and underscores only."
  }
  if (PYTHON_KEYWORDS.has(name)) return "Python keywords cannot be variables."
  if (existingNames.includes(name)) return "That variable already exists."
  return null
}

export function isSnakeCase(name: string) {
  return /^[a-z_][a-z0-9_]*$/.test(name)
}
