import { describe, expect, it } from "vitest"

import exampleConfig from "../../../examples/customer-support/pim.yaml?raw"

import {
  createDefaultPimConfig,
  findPimMappingsForPath,
  isSafeRelativePimPath,
  parsePimConfig,
  resolvePimMapping,
  serializePimConfig,
} from "./pim-config"

describe("parsePimConfig", () => {
  it("parses explicit nested .pim mappings", () => {
    const result = parsePimConfig(exampleConfig)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.config).toEqual({
      spec: "pim/v0.1",
      agents: {
        support: "support.pim",
        "quality-review": "review/quality-review.pim",
      },
    })
    expect(result.diagnostics).toEqual([])
  })

  it("requires a non-empty agents mapping", () => {
    const missing = parsePimConfig("spec: pim/v0.1\n")
    const empty = parsePimConfig("spec: pim/v0.1\nagents: {}\n")

    expect(missing.ok).toBe(false)
    expect(empty.ok).toBe(false)
    expect(empty.diagnostics).toEqual([
      expect.objectContaining({ code: "invalid-config", path: "$.agents" }),
    ])
  })

  it("rejects unsupported versions, malformed YAML, and duplicate keys", () => {
    const unsupported = parsePimConfig(
      "spec: pim/v9\nagents:\n  main: main.pim\n"
    )
    const malformed = parsePimConfig("spec: [\n")
    const duplicate = parsePimConfig(
      "spec: pim/v0.1\nagents:\n  main: main.pim\n  main: other.pim\n"
    )

    expect(unsupported.ok).toBe(false)
    expect(unsupported.diagnostics[0]).toMatchObject({
      code: "invalid-config",
      path: "$.spec",
    })
    expect(malformed.diagnostics[0]?.code).toBe("invalid-yaml")
    expect(duplicate.diagnostics[0]?.code).toBe("invalid-yaml")
  })

  it("rejects unknown fields instead of treating them as editor config", () => {
    const result = parsePimConfig(`
spec: pim/v0.1
agents:
  main: main.pim
workspace:
  name: obsolete
variables: {}
`)

    expect(result.ok).toBe(false)
    expect(result.diagnostics).toEqual([
      expect.objectContaining({ code: "unknown-field", path: "$.variables" }),
      expect.objectContaining({ code: "unknown-field", path: "$.workspace" }),
    ])
  })
})

describe("PIM configuration utilities", () => {
  it("serializes deterministically and round trips", () => {
    const config = createDefaultPimConfig()
    const first = serializePimConfig(config)
    const second = serializePimConfig(config)
    const reparsed = parsePimConfig(first)

    expect(first).toBe(second)
    expect(reparsed.ok).toBe(true)
    if (reparsed.ok) expect(reparsed.config).toEqual(config)
  })

  it.each([
    ["prompt.pim", true],
    ["research/support.pim", true],
    ["../support.pim", false],
    ["prompts/../support.pim", false],
    ["C:/prompts/support.pim", false],
    ["/prompts/support.pim", false],
    ["prompts\\support.pim", false],
    ["prompts//support.pim", false],
  ])("classifies portable path %s", (path, expected) => {
    expect(isSafeRelativePimPath(path)).toBe(expected)
  })

  it("resolves stable mappings directly from the workspace root", () => {
    const parsed = parsePimConfig(exampleConfig)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return

    expect(resolvePimMapping(parsed.config, "agents", "support")).toEqual({
      kind: "agents",
      name: "support",
      configuredPath: "support.pim",
      workspacePath: "support.pim",
    })
    expect(resolvePimMapping(parsed.config, "agents", "missing")).toBeNull()
    expect(findPimMappingsForPath(parsed.config, "support.pim")).toEqual([
      expect.objectContaining({ kind: "agents", name: "support" }),
    ])
  })
})
