import { describe, expect, it } from "vitest"

import { detectDuplicateInstructions } from "./duplicate-detection"
import { collectPromptIssues } from "./issues"
import { parsePrompt } from "./parser"
import { SEPARATOR_PRESETS } from "./separators"

describe("collectPromptIssues", () => {
  it("combines compiler diagnostics and duplicate findings", () => {
    const content = `<instructions>
Always verify the final answer before sending it.
</instructions>
<guardrails>
Always verify the final answer before sending it.
</guardrails>
<unfinished>
Missing a closing separator.`
    const parsed = parsePrompt(content, SEPARATOR_PRESETS.html)
    const duplicates = detectDuplicateInstructions(content, parsed)

    const issues = collectPromptIssues(content, parsed, duplicates)

    expect(issues.map((issue) => issue.category)).toEqual([
      "syntax",
      "duplicate",
    ])
    expect(issues[0]?.label).toBe("Unclosed Segment")
    expect(issues[1]?.locations).toHaveLength(2)
  })
})
