export type SegmentOrigin = "built-in" | "custom" | "document"

export interface SegmentDefinition {
  id: string
  name: string
  label: string
  origin: SegmentOrigin
}

export interface PromptVariable {
  id: string
  name: string
}

export type ShortcutOrigin = "built-in" | "custom"

export interface PromptShortcut {
  id: string
  text: string
  origin: ShortcutOrigin
}

export type SeparatorId = "html" | "mustache" | "brackets"

export interface SeparatorDefinition {
  id: SeparatorId
  label: string
  openStart: string
  openEnd: string
  closeStart: string
  closeEnd: string
}

export interface TextRange {
  startOffset: number
  endOffset: number
  startLine: number
  startColumn: number
  endLine: number
  endColumn: number
}

export interface ParsedSegment {
  key: string
  name: string
  openingRange: TextRange
  bodyRange: TextRange
  closingRange: TextRange
  fullRange: TextRange
}

export type DiagnosticCode =
  | "incomplete-boundary"
  | "invalid-name"
  | "unexpected-close"
  | "mismatched-close"
  | "unclosed-segment"
  | "nested-segment"

export interface PromptDiagnostic {
  code: DiagnosticCode
  severity: "error" | "warning"
  message: string
  range: TextRange
}

export interface ParseResult {
  segments: ParsedSegment[]
  diagnostics: PromptDiagnostic[]
  discoveredNames: string[]
}

export interface ModelDefinition {
  id: string
  label: string
  contextWindow: number
  encoding: "o200k_base"
}

export interface PromptWorkspace {
  schemaVersion: 1
  content: string
  segmentLibrary: SegmentDefinition[]
  shortcuts: PromptShortcut[]
  variables: PromptVariable[]
  separator: SeparatorDefinition
  selectedModelId: string
}
