import { describe, expect, it } from "vitest"

import { createDefaultPimAuthoringConfig } from "./pim-authoring"
import {
  compilePimSource,
  findPimVariableReferences,
  renderPimPrompt,
} from "./pim-compiler"

function configWithVariables() {
  const config = createDefaultPimAuthoringConfig()
  config.variables = {
    customer_name: { required: true, requestSpecific: false },
    locale: {
      required: false,
      requestSpecific: false,
      default: "en-US",
    },
  }
  return config
}

describe("compilePimSource", () => {
  it("preserves Markdown boundaries and excludes source comments", () => {
    const config = configWithVariables()
    const source = `// source note
## Role
Help {{customer_name}}.

### Style
Use {{locale}}.
`

    const result = compilePimSource(source, config, "markdown")

    expect(result.ok).toBe(true)
    expect(result.output).toBe(`## Role
Help {{customer_name}}.

### Style
Use {{locale}}.
`)
    expect(result.diagnostics).toEqual([])
  })

  it("compiles nested Markdown segments into paired XML", () => {
    const config = createDefaultPimAuthoringConfig()
    const source = `## Role
Primary
### Style guide
Concise
## Request
Do the work`

    const result = compilePimSource(source, config, "xml")

    expect(result.output).toBe(`<role>
Primary
<style_guide>
Concise
</style_guide>
</role>
<request>
Do the work
</request>`)
  })

  it("removes boundaries for plain output", () => {
    const config = createDefaultPimAuthoringConfig()
    const result = compilePimSource(
      "## Role\nPrimary\n## Request\nDo the work\n",
      config,
      "plain"
    )

    expect(result.output).toBe("Primary\nDo the work\n")
  })

  it("normalizes Markdown heading depth from the configured target", () => {
    const config = createDefaultPimAuthoringConfig()
    config.compiler.targets.docs = { format: "markdown", headingLevel: 3 }

    const result = compilePimSource(
      "# Role\nText\n## Detail\nMore",
      config,
      "docs"
    )

    expect(result.output).toBe("### Role\nText\n#### Detail\nMore")
  })

  it("reports undeclared and unused variables using workspace policy", () => {
    const config = configWithVariables()
    const result = compilePimSource(
      "## Request\nUse {{missing}}.",
      config,
      "markdown"
    )

    expect(result.ok).toBe(false)
    expect(result.diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "undeclared-variable",
          severity: "error",
          variableName: "missing",
        }),
        expect.objectContaining({
          code: "unused-variable",
          severity: "warning",
          variableName: "customer_name",
        }),
      ])
    )
  })

  it("returns a visible error for an unknown compiler target", () => {
    const result = compilePimSource(
      "## Role\nText",
      createDefaultPimAuthoringConfig(),
      "missing"
    )

    expect(result.ok).toBe(false)
    expect(result.output).toBe("## Role\nText")
    expect(result.diagnostics[0]?.code).toBe("missing-target")
  })
})

describe("renderPimPrompt", () => {
  it("substitutes values and defaults after structural compilation", () => {
    const config = configWithVariables()
    const result = renderPimPrompt(
      "## Request\nFor {{customer_name}} in {{locale}}.",
      config,
      { customer_name: "## Injected\nStill request data" },
      "xml"
    )

    expect(result.ok).toBe(true)
    expect(result.output).toBe(`<request>
For ## Injected
Still request data in en-US.
</request>`)
  })

  it("fails rendering when a required value is missing", () => {
    const config = configWithVariables()
    const result = renderPimPrompt(
      "## Request\nHello {{customer_name}}.",
      config,
      {},
      "plain"
    )

    expect(result.ok).toBe(false)
    expect(result.output).toBeNull()
    expect(result.diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "missing-variable",
          variableName: "customer_name",
        }),
      ])
    )
  })

  it("is deterministic for identical inputs", () => {
    const config = configWithVariables()
    const source = "## Request\nHello {{customer_name}}."
    const values = { customer_name: "Ada" }

    expect(renderPimPrompt(source, config, values, "xml")).toEqual(
      renderPimPrompt(source, config, values, "xml")
    )
  })
})

describe("findPimVariableReferences", () => {
  it("finds double-curly references with source lines", () => {
    expect(
      findPimVariableReferences("{{first}}\ntext {{ second }} and {{first}}")
    ).toEqual([
      { name: "first", line: 1 },
      { name: "second", line: 2 },
      { name: "first", line: 2 },
    ])
  })

  it("ignores references inside source-only comments", () => {
    expect(
      findPimVariableReferences("// {{hidden}}\nUse {{visible}}.", "//")
    ).toEqual([{ name: "visible", line: 2 }])
  })
})
