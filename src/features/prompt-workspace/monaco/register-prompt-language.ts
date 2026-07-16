import { parsePrompt } from "../domain/parser"
import type {
  PromptShortcut,
  PromptVariable,
  SegmentDefinition,
  SeparatorDefinition,
} from "../domain/types"

export const PROMPT_LANGUAGE_ID = "prompt-segments"
const MARKER_OWNER = "prompt-segments"
type Monaco = typeof import("monaco-editor/esm/vs/editor/editor.api.js")
export type PromptVariableStyle = "at" | "double-curly"

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function registerLanguage(monaco: Monaco) {
  if (
    !monaco.languages
      .getLanguages()
      .some((language) => language.id === PROMPT_LANGUAGE_ID)
  ) {
    monaco.languages.register({ id: PROMPT_LANGUAGE_ID })
  }
}

export type PromptCompletionContext =
  | {
      kind: "variable"
      partial: string
      startColumn: number
      replaceStartColumn?: number
    }
  | {
      kind: "shortcut"
      partial: string
      startColumn: number
      triggerColumn: number
    }
  | { kind: "segment"; partial: string; startColumn: number }

export function getPromptCompletionContext(
  beforeCursor: string,
  separator: SeparatorDefinition,
  variableStyle: PromptVariableStyle = "at"
): PromptCompletionContext | null {
  const variableMatch = beforeCursor.match(
    /(?:^|\s)@([A-Za-z_][A-Za-z0-9_]*)?$/
  )

  if (variableMatch) {
    const partial = variableMatch[1] ?? ""
    const startColumn = beforeCursor.length - partial.length + 1
    return {
      kind: "variable",
      partial,
      startColumn,
      ...(variableStyle === "double-curly"
        ? { replaceStartColumn: startColumn - 1 }
        : {}),
    }
  }

  if (variableStyle === "double-curly") {
    const pimVariableMatch = beforeCursor.match(
      /(?:^|\s)\{\{\s*([A-Za-z_][A-Za-z0-9_]*)?$/
    )
    if (pimVariableMatch) {
      const partial = pimVariableMatch[1] ?? ""
      const triggerColumn = beforeCursor.lastIndexOf("{{") + 1
      return {
        kind: "variable",
        partial,
        startColumn: beforeCursor.length - partial.length + 1,
        replaceStartColumn: triggerColumn,
      }
    }
  }

  const shortcutMatch = beforeCursor.match(/(?:^|\s)\\([^\s\\]*)$/)
  if (shortcutMatch) {
    const triggerColumn = beforeCursor.lastIndexOf("\\") + 1
    return {
      kind: "shortcut",
      partial: shortcutMatch[1] ?? "",
      startColumn: triggerColumn + 1,
      triggerColumn,
    }
  }

  if (separator.mode === "heading") {
    const headingMatch = beforeCursor.match(/^(\s*#{1,6}\s+)([A-Za-z0-9 _-]*)$/)
    if (!headingMatch) return null
    const partial = headingMatch[2] ?? ""
    return {
      kind: "segment",
      partial,
      startColumn: beforeCursor.length - partial.length + 1,
    }
  }

  const indentation = beforeCursor.length - beforeCursor.trimStart().length
  const boundaryText = beforeCursor.trimStart()
  if (!boundaryText.startsWith(separator.openStart)) return null

  const partial = boundaryText.slice(separator.openStart.length)
  if (!/^[A-Za-z0-9_-]*$/.test(partial)) return null

  return {
    kind: "segment",
    partial,
    startColumn: indentation + separator.openStart.length + 1,
  }
}

export function createSegmentCompletionSnippet(
  name: string,
  separator: SeparatorDefinition,
  indentation = ""
) {
  if (separator.mode === "heading") {
    const title = name
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (character) => character.toUpperCase())
    return `${title}\n${indentation}$0`
  }
  return `${name}${separator.openEnd}\n${indentation}$0\n${indentation}${separator.closeStart}${name}${separator.closeEnd}`
}

export function configurePromptLanguage(
  monaco: Monaco,
  separator: SeparatorDefinition,
  variables: PromptVariable[],
  segments: SegmentDefinition[],
  shortcuts: PromptShortcut[],
  variableStyle: PromptVariableStyle = "at",
  commentPrefix = "//"
) {
  registerLanguage(monaco)

  const openingPattern =
    separator.mode === "heading"
      ? /^\s*#{1,6}\s+.+$/
      : new RegExp(
          `^\\s*${escapeRegex(separator.openStart)}[A-Za-z][A-Za-z0-9_-]*${escapeRegex(separator.openEnd)}\\s*$`
        )
  const closingPattern =
    separator.mode === "heading"
      ? /$a/
      : new RegExp(
          `^\\s*${escapeRegex(separator.closeStart)}[A-Za-z][A-Za-z0-9_-]*${escapeRegex(separator.closeEnd)}\\s*$`
        )
  const commentPattern = new RegExp(`^\\s*${escapeRegex(commentPrefix)}.*$`)

  const tokenProvider = monaco.languages.setMonarchTokensProvider(
    PROMPT_LANGUAGE_ID,
    {
      tokenizer: {
        root: [
          [commentPattern, "comment"],
          [closingPattern, "tag"],
          [openingPattern, "tag"],
          [/@[A-Za-z_][A-Za-z0-9_]*/, "variable.predefined"],
          [/\{\{\s*[A-Za-z_][A-Za-z0-9_]*\s*\}\}/, "variable.predefined"],
        ],
      },
    }
  )

  const languageConfiguration = monaco.languages.setLanguageConfiguration(
    PROMPT_LANGUAGE_ID,
    {
      brackets:
        separator.mode === "paired"
          ? [
              [separator.openStart, separator.openEnd],
              [separator.closeStart, separator.closeEnd],
            ]
          : [],
      autoClosingPairs: [],
      surroundingPairs: [],
    }
  )

  const completionProvider = monaco.languages.registerCompletionItemProvider(
    PROMPT_LANGUAGE_ID,
    {
      triggerCharacters: [
        "@",
        "{",
        "\\",
        separator.mode === "heading"
          ? "#"
          : (separator.openStart.at(-1) ?? separator.openStart),
      ],
      provideCompletionItems(model, position) {
        const line = model.getLineContent(position.lineNumber)
        const beforeCursor = line.slice(0, position.column - 1)
        const context = getPromptCompletionContext(
          beforeCursor,
          separator,
          variableStyle
        )

        if (context?.kind === "variable") {
          return {
            suggestions: variables.map((variable) => ({
              label: variable.name,
              kind: monaco.languages.CompletionItemKind.Variable,
              insertText:
                variableStyle === "double-curly"
                  ? `{{${variable.name}}}`
                  : variable.name,
              filterText: variable.name,
              range: new monaco.Range(
                position.lineNumber,
                context.startColumn,
                position.lineNumber,
                position.column
              ),
              additionalTextEdits:
                context.replaceStartColumn !== undefined
                  ? [
                      {
                        range: new monaco.Range(
                          position.lineNumber,
                          context.replaceStartColumn,
                          position.lineNumber,
                          context.startColumn
                        ),
                        text: "",
                      },
                    ]
                  : undefined,
              detail: "Prompt variable",
            })),
          }
        }

        if (context?.kind === "shortcut") {
          return {
            suggestions: shortcuts.map((shortcut) => ({
              label: shortcut.text,
              kind: monaco.languages.CompletionItemKind.Text,
              insertText: shortcut.text,
              filterText: shortcut.text,
              range: new monaco.Range(
                position.lineNumber,
                context.startColumn,
                position.lineNumber,
                position.column
              ),
              additionalTextEdits: [
                {
                  range: new monaco.Range(
                    position.lineNumber,
                    context.triggerColumn,
                    position.lineNumber,
                    context.startColumn
                  ),
                  text: "",
                },
              ],
              detail:
                shortcut.origin === "built-in"
                  ? "Built-in shortcut"
                  : "Custom shortcut",
            })),
          }
        }

        if (context?.kind !== "segment") return { suggestions: [] }
        const indentation = beforeCursor.slice(
          0,
          beforeCursor.length - beforeCursor.trimStart().length
        )

        return {
          suggestions: segments.map((segment) => ({
            label: segment.label,
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertText: createSegmentCompletionSnippet(
              segment.name,
              separator,
              indentation
            ),
            insertTextRules:
              monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            filterText: segment.name,
            range: new monaco.Range(
              position.lineNumber,
              context.startColumn,
              position.lineNumber,
              position.column
            ),
            detail: `Insert ${segment.name} segment`,
          })),
        }
      },
    }
  )

  const foldingProvider = monaco.languages.registerFoldingRangeProvider(
    PROMPT_LANGUAGE_ID,
    {
      provideFoldingRanges(model) {
        return parsePrompt(model.getValue(), separator).segments.map(
          (segment) => ({
            start: segment.fullRange.startLine,
            end: segment.fullRange.endLine,
            kind: monaco.languages.FoldingRangeKind.Region,
          })
        )
      },
    }
  )

  return () => {
    tokenProvider.dispose()
    languageConfiguration.dispose()
    completionProvider.dispose()
    foldingProvider.dispose()
  }
}

export function updatePromptMarkers(
  monaco: Monaco,
  model: Parameters<typeof monaco.editor.setModelMarkers>[0],
  content: string,
  separator: SeparatorDefinition
) {
  const parsed = parsePrompt(content, separator)
  monaco.editor.setModelMarkers(
    model,
    MARKER_OWNER,
    parsed.diagnostics.map((diagnostic) => ({
      severity:
        diagnostic.severity === "error"
          ? monaco.MarkerSeverity.Error
          : monaco.MarkerSeverity.Warning,
      message: diagnostic.message,
      code: diagnostic.code,
      startLineNumber: diagnostic.range.startLine,
      startColumn: diagnostic.range.startColumn,
      endLineNumber: diagnostic.range.endLine,
      endColumn: diagnostic.range.endColumn,
    }))
  )
}
