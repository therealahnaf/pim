import { describe, expect, it } from "vitest"

import { SEPARATOR_PRESETS } from "./separators"
import {
  allocateInstanceName,
  insertSegmentAtLine,
  migrateSeparators,
  moveSegmentToLine,
} from "./text-transactions"

describe("text transactions", () => {
  it("allocates the lowest unused positive suffix", () => {
    expect(allocateInstanceName("role", ["role_1", "role_3"])).toBe("role_2")
  })

  it("inserts exactly three lines and returns the body caret", () => {
    const transaction = insertSegmentAtLine(
      "",
      "role",
      1,
      SEPARATOR_PRESETS.html
    )
    expect(transaction.content).toBe("<role_1>\n\n</role_1>")
    expect(transaction.caretOffset).toBe("<role_1>\n".length)
  })

  it("migrates only parsed separator boundaries", () => {
    const source = "<role>\nUse <strong>text</strong>.\n</role>"
    const migrated = migrateSeparators(
      source,
      SEPARATOR_PRESETS.html,
      SEPARATOR_PRESETS.brackets
    )
    expect(migrated).toBe("[[role]]\nUse <strong>text</strong>.\n[[/role]]")
  })

  it("moves a complete segment to another line", () => {
    const source = "<one>\n1\n</one>\n<two>\n2\n</two>"
    const moved = moveSegmentToLine(source, "two:1", 1, SEPARATOR_PRESETS.html)
    expect(moved?.content.startsWith("<two>\n2\n</two>\n<one>")).toBe(true)
  })

  it("blocks separator migration when structure is invalid", () => {
    expect(
      migrateSeparators(
        "<role>\ntext",
        SEPARATOR_PRESETS.html,
        SEPARATOR_PRESETS.brackets
      )
    ).toBeNull()
  })

  it("inserts and migrates boundary-based Markdown without closing headings", () => {
    const inserted = insertSegmentAtLine(
      "",
      "main_task",
      1,
      SEPARATOR_PRESETS.markdown
    )
    expect(inserted.content).toBe("## Main Task 1\n\n")

    const markdown = migrateSeparators(
      "<role>\nText\n</role>",
      SEPARATOR_PRESETS.html,
      SEPARATOR_PRESETS.markdown
    )
    expect(markdown).toBe("## Role\nText\n")
    expect(
      migrateSeparators(
        "## Role\nText",
        SEPARATOR_PRESETS.markdown,
        SEPARATOR_PRESETS.html
      )
    ).toBe("<role>\nText\n</role>\n")
  })
})
