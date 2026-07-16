export type SegmentOrigin = "built-in" | "custom" | "document"
export type ProviderId = "openai" | "anthropic" | "google"
export type PromptRole = "system" | "user" | "assistant"

export interface SegmentDefinition {
  id: string
  name: string
  label: string
  origin: SegmentOrigin
  requestSpecific?: boolean
  recommendedRole?: PromptRole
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

export type SeparatorId = "html" | "mustache" | "brackets" | "markdown"

export interface SeparatorDefinition {
  id: SeparatorId
  label: string
  mode: "paired" | "heading"
  openStart: string
  openEnd: string
  closeStart: string
  closeEnd: string
  headingLevel?: number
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
  closingRange?: TextRange
  fullRange: TextRange
  headingLevel?: number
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
  providerId: ProviderId
  contextWindow: number
  encoding: "o200k_base"
  tokenCountMode: "local-tokenizer" | "estimate"
}

export interface ProviderPreset {
  id: ProviderId
  label: string
  description: string
  recommendedSeparatorId: SeparatorId
  documentationUrl: string
  segments: Array<{
    name: string
    label: string
    role: PromptRole
    requestSpecific: boolean
  }>
}

export interface PromptWorkspace {
  schemaVersion: 1
  content: string
  commentPrefix: string
  segmentLibrary: SegmentDefinition[]
  shortcuts: PromptShortcut[]
  variables: PromptVariable[]
  separator: SeparatorDefinition
  selectedProviderId: ProviderId
  selectedModelId: string
  lockedSegmentNames: string[]
}
