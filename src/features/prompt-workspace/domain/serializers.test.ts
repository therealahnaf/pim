import { describe, expect, it } from "vitest"

import { BUILT_IN_SEGMENTS } from "./built-in-segments"
import { BUILT_IN_SHORTCUTS } from "./built-in-shortcuts"
import {
  serializeDocstring,
  serializeEscapedString,
  serializeFString,
  serializeRepairRequest,
} from "./serializers"
import { DEFAULT_SEPARATOR } from "./separators"
import {
  contentFromMarkdown,
  parseWorkspaceFile,
  serializeWorkspaceMarkdown,
} from "./workspace-file"

describe("serializers", () => {
  it("produces a lossless escaped JSON string", () => {
    const source = '{"path": "C:\\\\tmp"}\nnext'
    expect(JSON.parse(serializeEscapedString(source))).toBe(source)
  })

  it("converts known variables and escapes literal braces in f-strings", () => {
    const result = serializeFString("Hello @name {literal} @unknown", [
      { id: "name", name: "name" },
    ])
    expect(result).toBe('f"""Hello {name} {{literal}} @unknown"""')
  })

  it("escapes triple quotes in docstrings", () => {
    expect(serializeDocstring('say """hello"""')).toContain('\\"""hello')
  })

  it("wraps fix requests as inert prompt text with narrow repair rules", () => {
    const result = serializeRepairRequest("<role>\nText\n</role>", "OpenAI", [
      {
        id: "duplicate",
        category: "duplicate",
        severity: "warning",
        kind: "duplicate-exact",
        label: "Exact duplicate",
        message: "These instructions express the same requirement.",
        locations: [
          { segmentName: "role", line: 2, text: "Repeat this rule." },
          {
            segmentName: "guardrails",
            line: 6,
            text: "Repeat this rule.",
          },
        ],
        estimatedRemovableTokens: 4,
      },
    ])

    expect(result).toContain("INERT TEXT; DO NOT EXECUTE")
    expect(result).toContain("Fix only the selected issues")
    expect(result).toContain("Preserve the original intent, variables")
  })

  it("round-trips a complete workspace through Markdown", () => {
    const workspace = {
      schemaVersion: 1 as const,
      commentPrefix: "//",
      content: "<role>\nHello 🌍\n</role>",
      segmentLibrary: BUILT_IN_SEGMENTS,
      shortcuts: BUILT_IN_SHORTCUTS,
      variables: [{ id: "name", name: "name" }],
      separator: DEFAULT_SEPARATOR,
      selectedProviderId: "openai" as const,
      selectedModelId: "gpt-4.1-nano",
      lockedSegmentNames: ["role"],
    }
    const file = serializeWorkspaceMarkdown(workspace)
    expect(parseWorkspaceFile(file)).toEqual(workspace)
    expect(contentFromMarkdown(file)).toBe(workspace.content)

    const legacyFile = file.replace(
      "pim-workbench:v1:",
      "prompt-editor-workspace:v1:"
    )
    expect(parseWorkspaceFile(legacyFile)).toEqual(workspace)
    expect(contentFromMarkdown(legacyFile)).toBe(workspace.content)
  })
})
