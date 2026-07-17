import { describe, expect, it } from "vitest"

import { SEPARATOR_PRESETS } from "../domain/separators"
import {
  createSegmentCompletionSnippet,
  getPromptCompletionContext,
} from "./register-prompt-language"

describe("getPromptCompletionContext", () => {
  it("recognizes variable references at token boundaries", () => {
    expect(getPromptCompletionContext("@", SEPARATOR_PRESETS.html)).toEqual({
      kind: "variable",
      partial: "",
      startColumn: 2,
    })
    expect(
      getPromptCompletionContext("Hello @birth", SEPARATOR_PRESETS.html)
    ).toEqual({
      kind: "variable",
      partial: "birth",
      startColumn: 8,
    })
  })

  it("does not offer variables in the middle of another token", () => {
    expect(
      getPromptCompletionContext("name@example", SEPARATOR_PRESETS.html)
    ).toBeNull()
  })

  it("supports @ and double-curly completion in PIM source", () => {
    expect(
      getPromptCompletionContext(
        "Hello @cust",
        SEPARATOR_PRESETS.markdown,
        "double-curly"
      )
    ).toEqual({
      kind: "variable",
      partial: "cust",
      startColumn: 8,
      replaceStartColumn: 7,
    })
    expect(
      getPromptCompletionContext(
        "Hello {{ cust",
        SEPARATOR_PRESETS.markdown,
        "double-curly"
      )
    ).toEqual({
      kind: "variable",
      partial: "cust",
      startColumn: 10,
      replaceStartColumn: 7,
    })
  })

  it("recognizes shortcut triggers at token boundaries", () => {
    expect(getPromptCompletionContext("\\", SEPARATOR_PRESETS.html)).toEqual({
      kind: "shortcut",
      partial: "",
      startColumn: 2,
      triggerColumn: 1,
    })
    expect(
      getPromptCompletionContext("Use \\DO", SEPARATOR_PRESETS.html)
    ).toEqual({
      kind: "shortcut",
      partial: "DO",
      startColumn: 6,
      triggerColumn: 5,
    })
    expect(
      getPromptCompletionContext("C:\\temp", SEPARATOR_PRESETS.html)
    ).toBeNull()
  })

  it("recognizes segment boundaries for every separator preset", () => {
    expect(getPromptCompletionContext("  <ro", SEPARATOR_PRESETS.html)).toEqual(
      {
        kind: "segment",
        partial: "ro",
        startColumn: 4,
      }
    )
    expect(
      getPromptCompletionContext("{{#main", SEPARATOR_PRESETS.mustache)
    ).toEqual({
      kind: "segment",
      partial: "main",
      startColumn: 4,
    })
    expect(
      getPromptCompletionContext("[[guard", SEPARATOR_PRESETS.brackets)
    ).toEqual({
      kind: "segment",
      partial: "guard",
      startColumn: 3,
    })
    expect(
      getPromptCompletionContext("## Ro", SEPARATOR_PRESETS.markdown)
    ).toEqual({
      kind: "segment",
      partial: "Ro",
      startColumn: 4,
    })
  })

  it("does not offer segments from prose or closing boundaries", () => {
    expect(
      getPromptCompletionContext("Use <strong", SEPARATOR_PRESETS.html)
    ).toBeNull()
    expect(getPromptCompletionContext("</", SEPARATOR_PRESETS.html)).toBeNull()
  })

  it("builds full segment snippets with the caret in the body", () => {
    expect(
      createSegmentCompletionSnippet("role", SEPARATOR_PRESETS.html, "  ")
    ).toBe("role>\n  $0\n  </role>")
    expect(
      createSegmentCompletionSnippet("role", SEPARATOR_PRESETS.mustache)
    ).toBe("role}}\n$0\n{{/role}}")
    expect(
      createSegmentCompletionSnippet("role", SEPARATOR_PRESETS.brackets)
    ).toBe("role]]\n$0\n[[/role]]")
    expect(
      createSegmentCompletionSnippet("main_task", SEPARATOR_PRESETS.markdown)
    ).toBe("Main Task\n$0")
  })
})
