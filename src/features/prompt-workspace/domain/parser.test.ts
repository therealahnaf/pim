import { describe, expect, it } from "vitest"

import { parsePrompt } from "./parser"
import { SEPARATOR_PRESETS } from "./separators"

describe("parsePrompt", () => {
  it("parses complete top-level segments and discovers names", () => {
    const result = parsePrompt(
      "<role>\nHello\n</role>\n<role>\nAgain\n</role>",
      SEPARATOR_PRESETS.html
    )

    expect(result.segments.map((segment) => segment.key)).toEqual([
      "role:1",
      "role:2",
    ])
    expect(result.discoveredNames).toEqual(["role"])
    expect(result.diagnostics).toEqual([])
  })

  it("reports partial, mismatched, unclosed, and unexpected boundaries", () => {
    const partial = parsePrompt("<role", SEPARATOR_PRESETS.html)
    expect(partial.diagnostics[0]?.code).toBe("incomplete-boundary")

    const mismatched = parsePrompt(
      "<role>\nText\n</persona>",
      SEPARATOR_PRESETS.html
    )
    expect(mismatched.diagnostics.map((item) => item.code)).toEqual([
      "mismatched-close",
      "unclosed-segment",
    ])

    const unexpected = parsePrompt("</role>", SEPARATOR_PRESETS.html)
    expect(unexpected.diagnostics[0]?.code).toBe("unexpected-close")
  })

  it("does not treat inline HTML as a segment", () => {
    const result = parsePrompt(
      "<role>\n<strong>text</strong>\n</role>",
      SEPARATOR_PRESETS.html
    )
    expect(result.segments).toHaveLength(1)
    expect(result.diagnostics).toEqual([])
  })

  it("supports alternate separators and CRLF", () => {
    const result = parsePrompt(
      "[[role]]\r\nText\r\n[[/role]]",
      SEPARATOR_PRESETS.brackets
    )
    expect(result.segments[0]?.name).toBe("role")
    expect(result.segments[0]?.bodyRange.startOffset).toBe(10)
  })
})
