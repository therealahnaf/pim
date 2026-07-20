import type {
  ParseResult,
  PromptVariable,
  SeparatorDefinition,
} from "@pim/core"
import type {
  PromptInlineCompletionProvider,
  PromptInlineCompletionRequest,
} from "@pim/editor/inline-completion"

import {
  getPromptCompletionContext,
  PROMPT_LANGUAGE_ID,
  type PromptVariableStyle,
} from "./register-prompt-language"

type Monaco = typeof import("monaco-editor/esm/vs/editor/editor.api.js")
type StandaloneEditor = import("monaco-editor").editor.IStandaloneCodeEditor
type TextModel = import("monaco-editor").editor.ITextModel
type Position = import("monaco-editor").Position

const EMPTY_COMPLETIONS = { items: [] as const }

interface CompletionEligibilityInput {
  document: string
  documentVersion: number
  cursorOffset: number
  lineBeforeCursor: string
  hasSelection: boolean
  hasSelectedSuggestion: boolean
  isVimEnabled: boolean
  isVimInsertMode: boolean
  parsed: ParseResult
  lockedSegmentNames: string[]
  variables: PromptVariable[]
  separator: SeparatorDefinition
  variableStyle: PromptVariableStyle
  commentPrefix: string
}

export function createPromptInlineCompletionRequest({
  document,
  documentVersion,
  cursorOffset,
  lineBeforeCursor,
  hasSelection,
  hasSelectedSuggestion,
  isVimEnabled,
  isVimInsertMode,
  parsed,
  lockedSegmentNames,
  variables,
  separator,
  variableStyle,
  commentPrefix,
}: CompletionEligibilityInput): PromptInlineCompletionRequest | null {
  if (hasSelection || hasSelectedSuggestion) return null
  if (isVimEnabled && !isVimInsertMode) return null
  if (commentPrefix && lineBeforeCursor.trimStart().startsWith(commentPrefix)) {
    return null
  }
  if (getPromptCompletionContext(lineBeforeCursor, separator, variableStyle)) {
    return null
  }

  const isOnSegmentBoundary = parsed.segments.some(
    (segment) =>
      (cursorOffset >= segment.openingRange.startOffset &&
        cursorOffset <= segment.openingRange.endOffset) ||
      (segment.closingRange !== undefined &&
        cursorOffset >= segment.closingRange.startOffset &&
        cursorOffset <= segment.closingRange.endOffset)
  )
  if (isOnSegmentBoundary) return null

  const lockedSegment = parsed.segments.find(
    (segment) =>
      lockedSegmentNames.includes(segment.name) &&
      cursorOffset >= segment.fullRange.startOffset &&
      cursorOffset <= segment.fullRange.endOffset
  )
  if (lockedSegment) return null

  const activeSegment = parsed.segments.find(
    (segment) =>
      cursorOffset >= segment.bodyRange.startOffset &&
      cursorOffset <= segment.bodyRange.endOffset
  )

  return {
    document,
    cursorOffset,
    documentVersion,
    ...(activeSegment ? { activeSegmentName: activeSegment.name } : {}),
    variableNames: variables.map((variable) => variable.name),
  }
}

interface RegisterPromptInlineCompletionOptions {
  monaco: Monaco
  editorInstance: StandaloneEditor
  provider: PromptInlineCompletionProvider
  getContext: () => PromptInlineCompletionContext
}

interface PromptInlineCompletionContext {
  parsed: ParseResult
  lockedSegmentNames: string[]
  variables: PromptVariable[]
  separator: SeparatorDefinition
  variableStyle: PromptVariableStyle
  commentPrefix: string
  isVimEnabled: boolean
  isVimInsertMode: () => boolean
}

function cursorStillMatches(
  editorInstance: StandaloneEditor,
  model: TextModel,
  position: Position,
  documentVersion: number
) {
  const currentPosition = editorInstance.getPosition()
  const selection = editorInstance.getSelection()
  return (
    model.getVersionId() === documentVersion &&
    currentPosition?.lineNumber === position.lineNumber &&
    currentPosition.column === position.column &&
    Boolean(selection?.isEmpty())
  )
}

export function registerPromptInlineCompletion({
  monaco,
  editorInstance,
  provider,
  getContext,
}: RegisterPromptInlineCompletionOptions) {
  let activeController: AbortController | null = null

  const cancelActiveRequest = () => {
    activeController?.abort()
    activeController = null
  }

  const modelChange =
    editorInstance.onDidChangeModelContent(cancelActiveRequest)
  const cursorChange =
    editorInstance.onDidChangeCursorPosition(cancelActiveRequest)
  const registration = monaco.languages.registerInlineCompletionsProvider(
    PROMPT_LANGUAGE_ID,
    {
      displayName: "PIM Tab completion",
      debounceDelayMs: 300,
      async provideInlineCompletions(model, position, context, token) {
        cancelActiveRequest()
        if (
          model !== editorInstance.getModel() ||
          token.isCancellationRequested
        ) {
          return EMPTY_COMPLETIONS
        }

        const selection = editorInstance.getSelection()
        const cursorOffset = model.getOffsetAt(position)
        const documentVersion = model.getVersionId()
        const lineBeforeCursor = model
          .getLineContent(position.lineNumber)
          .slice(0, position.column - 1)
        const promptContext = getContext()
        const request = createPromptInlineCompletionRequest({
          document: model.getValue(),
          documentVersion,
          cursorOffset,
          lineBeforeCursor,
          hasSelection: !selection?.isEmpty(),
          hasSelectedSuggestion: Boolean(context.selectedSuggestionInfo),
          isVimEnabled: promptContext.isVimEnabled,
          isVimInsertMode: promptContext.isVimInsertMode(),
          parsed: promptContext.parsed,
          lockedSegmentNames: promptContext.lockedSegmentNames,
          variables: promptContext.variables,
          separator: promptContext.separator,
          variableStyle: promptContext.variableStyle,
          commentPrefix: promptContext.commentPrefix,
        })
        if (!request) return EMPTY_COMPLETIONS

        const controller = new AbortController()
        activeController = controller
        const cancellation = token.onCancellationRequested(() => {
          controller.abort()
        })

        try {
          const result = await provider(request, controller.signal)
          if (
            !result?.insertText ||
            controller.signal.aborted ||
            token.isCancellationRequested ||
            !cursorStillMatches(
              editorInstance,
              model,
              position,
              documentVersion
            )
          ) {
            return EMPTY_COMPLETIONS
          }

          if (
            /\r|\n/.test(result.insertText) &&
            position.column !== model.getLineMaxColumn(position.lineNumber)
          ) {
            return EMPTY_COMPLETIONS
          }

          return {
            items: [
              {
                insertText: result.insertText,
                range: new monaco.Range(
                  position.lineNumber,
                  position.column,
                  position.lineNumber,
                  position.column
                ),
              },
            ],
            suppressSuggestions: false,
          }
        } catch {
          return EMPTY_COMPLETIONS
        } finally {
          cancellation.dispose()
          if (activeController === controller) activeController = null
        }
      },
      disposeInlineCompletions() {},
    }
  )

  return {
    dispose() {
      cancelActiveRequest()
      modelChange.dispose()
      cursorChange.dispose()
      registration.dispose()
    },
  }
}
