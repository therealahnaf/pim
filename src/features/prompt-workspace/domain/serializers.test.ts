import { describe, expect, it } from "vitest"

import { BUILT_IN_SEGMENTS } from "./built-in-segments"
import { BUILT_IN_SHORTCUTS } from "./built-in-shortcuts"
import {
  serializeDocstring,
  serializeEscapedString,
  serializeFString,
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

  it("round-trips a complete workspace through Markdown", () => {
    const workspace = {
      schemaVersion: 1 as const,
      content: "<role>\nHello 🌍\n</role>",
      segmentLibrary: BUILT_IN_SEGMENTS,
      shortcuts: BUILT_IN_SHORTCUTS,
      variables: [{ id: "name", name: "name" }],
      separator: DEFAULT_SEPARATOR,
      selectedModelId: "gpt-4.1-nano",
    }
    const file = serializeWorkspaceMarkdown(workspace)
    expect(parseWorkspaceFile(file)).toEqual(workspace)
    expect(contentFromMarkdown(file)).toBe(workspace.content)
  })
})
