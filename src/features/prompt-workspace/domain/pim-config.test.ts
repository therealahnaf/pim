import { describe, expect, it } from "vitest"

import exampleConfig from "../../../../examples/customer-support/pim.yaml?raw"

import {
  createDefaultPimConfig,
  findPimMappingsForPath,
  isSafeRelativePimPath,
  parsePimConfig,
  resolvePimMapping,
  serializePimConfig,
} from "./pim-config"

describe("parsePimConfig", () => {
  it("parses the conformance example and resolves defaults", () => {
    const result = parsePimConfig(exampleConfig)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.config.workspace.name).toBe("customer-support")
    expect(result.config.source.segmentSyntax).toBe("markdown-headings")
    expect(result.config.agents.support).toBe("agents/support.prompt.md")
    expect(result.config.segments.request).toMatchObject({
      label: "Request",
      requestSpecific: true,
    })
    expect(result.config.variables.customer_message).toMatchObject({
      required: true,
      requestSpecific: true,
    })
    expect(result.diagnostics).toEqual([])
  })

  it("fills portable defaults for a minimal workspace", () => {
    const result = parsePimConfig(`spec: pim/v0.1\nworkspace:\n  name: docs\n`)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.config.workspace.promptDirectory).toBe("prompts")
    expect(result.config.source.commentPrefix).toBe("//")
    expect(result.config.segments).toEqual({})
    expect(result.config.compiler.defaultTarget).toBe("markdown")
    expect(result.config.compiler.targets).toHaveProperty("xml")
  })

  it("rejects unsupported versions and malformed YAML", () => {
    const unsupported = parsePimConfig(
      `spec: pim/v9\nworkspace:\n  name: docs\n`
    )
    const malformed = parsePimConfig(`spec: [\n`)

    expect(unsupported.ok).toBe(false)
    expect(unsupported.diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "invalid-config",
          path: "$.spec",
        }),
      ])
    )
    expect(malformed.ok).toBe(false)
    expect(malformed.diagnostics[0]?.code).toBe("invalid-yaml")
  })

  it("rejects escaping paths and Python keywords", () => {
    const result = parsePimConfig(`
spec: pim/v0.1
workspace:
  name: docs
agents:
  support: ../outside.prompt.md
variables:
  class:
    required: true
`)

    expect(result.ok).toBe(false)
    expect(result.diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "$.agents.support" }),
        expect.objectContaining({
          code: "invalid-variable",
          path: "$.variables.class",
        }),
      ])
    )
  })

  it("warns about unknown fields without failing a valid config", () => {
    const result = parsePimConfig(`
spec: pim/v0.1
workspace:
  name: docs
  futureOption: true
futureRoot: true
`)

    expect(result.ok).toBe(true)
    expect(result.diagnostics).toEqual([
      expect.objectContaining({
        code: "unknown-field",
        path: "$.futureRoot",
      }),
      expect.objectContaining({
        code: "unknown-field",
        path: "$.workspace.futureOption",
      }),
    ])
  })

  it("requires the default compiler target to exist", () => {
    const result = parsePimConfig(`
spec: pim/v0.1
workspace:
  name: docs
compiler:
  defaultTarget: missing
  targets:
    plain:
      format: plain
`)

    expect(result.ok).toBe(false)
    expect(result.diagnostics).toEqual([
      expect.objectContaining({
        code: "missing-compiler-target",
        path: "$.compiler.defaultTarget",
      }),
    ])
  })
})

describe("PIM configuration utilities", () => {
  it("serializes deterministically and round trips", () => {
    const config = createDefaultPimConfig("sample")
    const first = serializePimConfig(config)
    const second = serializePimConfig(config)
    const reparsed = parsePimConfig(first)

    expect(first).toBe(second)
    expect(reparsed.ok).toBe(true)
    if (reparsed.ok) expect(reparsed.config).toEqual(config)
  })

  it.each([
    ["prompts/agent.prompt.md", true],
    ["agents/support.prompt.md", true],
    ["../support.prompt.md", false],
    ["prompts/../support.prompt.md", false],
    ["C:/prompts/support.prompt.md", false],
    ["/prompts/support.prompt.md", false],
    ["prompts\\support.prompt.md", false],
  ])("classifies portable path %s", (path, expected) => {
    expect(isSafeRelativePimPath(path)).toBe(expected)
  })

  it("resolves stable mappings beneath the prompt directory", () => {
    const parsed = parsePimConfig(exampleConfig)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return

    expect(resolvePimMapping(parsed.config, "agents", "support")).toEqual({
      kind: "agents",
      name: "support",
      configuredPath: "agents/support.prompt.md",
      workspacePath: "prompts/agents/support.prompt.md",
    })
    expect(resolvePimMapping(parsed.config, "agents", "missing")).toBeNull()
    expect(
      findPimMappingsForPath(parsed.config, "prompts/agents/support.prompt.md")
    ).toEqual([expect.objectContaining({ kind: "agents", name: "support" })])
  })
})
