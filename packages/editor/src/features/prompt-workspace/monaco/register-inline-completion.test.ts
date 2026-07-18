import { describe, expect, it } from "vitest"

import { parsePrompt, SEPARATOR_PRESETS } from "@pim/core"

import { createPromptInlineCompletionRequest } from "./register-inline-completion"

const document = `<role>\nWrite concise answers for @audience.\n</role>`
const parsed = parsePrompt(document, SEPARATOR_PRESETS.html)
const variables = [{ id: "audience", name: "audience" }]

function request(
  overrides: Partial<
    Parameters<typeof createPromptInlineCompletionRequest>[0]
  > = {}
) {
  const cursorOffset = document.indexOf(" answers") + " answers".length
  return createPromptInlineCompletionRequest({
    document,
    documentVersion: 7,
    cursorOffset,
    lineBeforeCursor: "Write concise answers",
    hasSelection: false,
    hasSelectedSuggestion: false,
    isVimEnabled: false,
    isVimInsertMode: false,
    parsed,
    lockedSegmentNames: [],
    variables,
    separator: SEPARATOR_PRESETS.html,
    variableStyle: "at",
    commentPrefix: "//",
    ...overrides,
  })
}

describe("createPromptInlineCompletionRequest", () => {
  it("builds context for editable segment content", () => {
    expect(request()).toEqual({
      document,
      cursorOffset: document.indexOf(" answers") + " answers".length,
      documentVersion: 7,
      activeSegmentName: "role",
      variableNames: ["audience"],
    })
  })

  it("yields to deterministic prompt suggestions", () => {
    expect(request({ lineBeforeCursor: "Use @aud" })).toBeNull()
    expect(request({ lineBeforeCursor: "Use \\DO" })).toBeNull()
    expect(request({ lineBeforeCursor: "<ro" })).toBeNull()
  })

  it("stays inactive in comments and locked segments", () => {
    expect(request({ lineBeforeCursor: "  // editor note" })).toBeNull()
    expect(request({ lockedSegmentNames: ["role"] })).toBeNull()
  })

  it("stays inactive on complete segment boundary lines", () => {
    expect(
      request({
        cursorOffset: "<role>".length,
        lineBeforeCursor: "<role>",
      })
    ).toBeNull()
    expect(
      request({
        cursorOffset: document.length,
        lineBeforeCursor: "</role>",
      })
    ).toBeNull()
  })

  it("stays inactive for selections, visible suggestions, and Vim normal mode", () => {
    expect(request({ hasSelection: true })).toBeNull()
    expect(request({ hasSelectedSuggestion: true })).toBeNull()
    expect(request({ isVimEnabled: true, isVimInsertMode: false })).toBeNull()
    expect(
      request({ isVimEnabled: true, isVimInsertMode: true })
    ).not.toBeNull()
  })
})
