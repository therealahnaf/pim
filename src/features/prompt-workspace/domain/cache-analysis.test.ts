import { describe, expect, it } from "vitest"

import { BUILT_IN_SEGMENTS } from "./built-in-segments"
import { findCacheFriendlyPrefix } from "./cache-analysis"
import { parsePrompt } from "./parser"
import { SEPARATOR_PRESETS } from "./separators"

describe("cache-friendly prefix", () => {
  it("stops before the first request-specific segment", () => {
    const source = `<role>
Static.
</role>
<main_task>
Ask @name.
</main_task>`
    const parsed = parsePrompt(source, SEPARATOR_PRESETS.html)
    const prefix = findCacheFriendlyPrefix(source, parsed, BUILT_IN_SEGMENTS)

    expect(source.slice(prefix.endOffset)).toMatch(/^<main_task>/)
    expect(prefix.hasDynamicBoundary).toBe(true)
  })

  it("stops at an earlier variable inside a static segment", () => {
    const source = `<role>
Address @name politely.
</role>`
    const parsed = parsePrompt(source, SEPARATOR_PRESETS.html)
    const prefix = findCacheFriendlyPrefix(source, parsed, BUILT_IN_SEGMENTS)

    expect(source.slice(prefix.endOffset)).toMatch(/^@name/)
  })

  it("finds PIM variables while ignoring source-only comments", () => {
    const source = `// {{hidden}}
## Role
Static text
## Request
Hello {{customer_name}}`
    const parsed = parsePrompt(source, SEPARATOR_PRESETS.markdown)
    const prefix = findCacheFriendlyPrefix(
      source,
      parsed,
      BUILT_IN_SEGMENTS,
      "//"
    )

    expect(source.slice(prefix.endOffset)).toMatch(/^\{\{customer_name\}\}/)
    expect(prefix.endLine).toBe(5)
  })
})
