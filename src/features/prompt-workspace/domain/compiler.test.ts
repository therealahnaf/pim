import { describe, expect, it } from "vitest"

import { SEPARATOR_PRESETS } from "./separators"
import { parsePrompt } from "./parser"
import { compilePrompt, compileSegment } from "./compiler"

describe("prompt compiler", () => {
  it("removes comment lines without removing project content", () => {
    const source = `// project note
<role>
Keep this.
  // another note
</role>`

    expect(compilePrompt(source)).toBe(`<role>
Keep this.
</role>`)
    expect(source).toContain("project note")
  })

  it("counts a compiled segment with its complete boundaries", () => {
    const source = `<role>
// hidden
Keep this.
</role>`
    const segment = parsePrompt(source, SEPARATOR_PRESETS.html).segments[0]!
    expect(compileSegment(source, segment)).toBe(`<role>
Keep this.
</role>`)
  })

  it("uses a workspace-specific source comment prefix", () => {
    const source = `;; source note
## Role
Keep this.
// this is ordinary prompt text`

    expect(compilePrompt(source, ";;")).toBe(`## Role
Keep this.
// this is ordinary prompt text`)
  })
})
