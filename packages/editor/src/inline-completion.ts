export interface PromptInlineCompletionRequest {
  document: string
  cursorOffset: number
  documentVersion: number
  activeSegmentName?: string
  variableNames: string[]
}

export interface PromptInlineCompletionResult {
  insertText: string
}

export type PromptInlineCompletionProvider = (
  request: PromptInlineCompletionRequest,
  signal: AbortSignal
) => Promise<PromptInlineCompletionResult | null>
