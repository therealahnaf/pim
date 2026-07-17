import { describe, expect, it } from "vitest"

import { detectDuplicateInstructions } from "./duplicate-detection"
import { parsePrompt } from "./parser"
import { SEPARATOR_PRESETS } from "./separators"

describe("duplicate instruction detection", () => {
  it("detects normalized and semantic duplicates in two stages", () => {
    const source = `<instructions>
Always validate every user input before processing the request.
</instructions>
<guardrails>
ALWAYS validate every user input before processing the request!
Before every request: processing user input? Always validate.
</guardrails>`
    const parsed = parsePrompt(source, SEPARATOR_PRESETS.html)
    const issues = detectDuplicateInstructions(source, parsed)

    expect(issues.map((issue) => issue.kind)).toContain("exact")
    expect(issues.map((issue) => issue.kind)).toContain("semantic")
    expect(issues.every((issue) => issue.estimatedRemovableTokens > 0)).toBe(
      true
    )
  })

  it("ignores examples, quoted material, and comments", () => {
    const source = `<instructions>
Never expose private customer details in generated responses.
// Never expose private customer details in generated responses.
> Never expose private customer details in generated responses.
</instructions>
<examples>
Never expose private customer details in generated responses.
</examples>`
    const parsed = parsePrompt(source, SEPARATOR_PRESETS.html)

    expect(detectDuplicateInstructions(source, parsed)).toEqual([])
  })
})
