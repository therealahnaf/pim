import { describe, expect, it } from "vitest"

import {
  agentIdsFromPromptPath,
  PimTemplateSyntaxError,
  PimVariableMismatchError,
  PimVariableSerializationError,
  referencedPromptVariables,
  renderPromptString,
  resolveAgentPromptPath,
} from "./agent-prompts"
import type { PimConfig } from "./pim-config"

const config: PimConfig = {
  spec: "pim/v0.1",
  agents: {
    lead: "supervisor.pim",
    reviewer: "shared/review.pim",
    verifier: "shared/review.pim",
  },
}

describe("agent prompt resolution", () => {
  it("resolves explicit mappings without path-derived fallback", () => {
    expect(resolveAgentPromptPath(config, "lead")).toBe("supervisor.pim")
    expect(resolveAgentPromptPath(config, "supervisor")).toBeNull()
    expect(agentIdsFromPromptPath(config, "shared/review.pim")).toEqual([
      "reviewer",
      "verifier",
    ])
  })
})

describe("prompt variable rendering", () => {
  it("infers exact variables and preserves ordinary braces", () => {
    const source =
      'Hello {{ customer_name }}. {{context}} JSON: {"nested": true}'
    expect(referencedPromptVariables(source)).toEqual([
      "context",
      "customer_name",
    ])
    expect(
      renderPromptString(source, {
        customer_name: "Ahnaf",
        context: { priority: 1, audience: "developers" },
      })
    ).toBe(
      'Hello Ahnaf. {"audience":"developers","priority":1} JSON: {"nested": true}'
    )
  })

  it("renders escaped and repeated placeholders in one pass", () => {
    expect(
      renderPromptString("\\{{literal}} {{value}} {{ value }}", {
        value: "{{not_evaluated}}",
      })
    ).toBe("{{literal}} {{not_evaluated}} {{not_evaluated}}")
  })

  it("reports sorted missing and extra variables before rendering", () => {
    expect(() => renderPromptString("{{z}} {{a}}", { y: 1, b: 2 })).toThrow(
      PimVariableMismatchError
    )
    try {
      renderPromptString("{{z}} {{a}}", { y: 1, b: 2 })
    } catch (error) {
      expect(error).toMatchObject({
        missing: ["a", "z"],
        extra: ["b", "y"],
      })
    }
  })

  it("reports malformed placeholders with line and column", () => {
    expect(() => renderPromptString("Line one\n{{ class }}", {})).toThrow(
      PimTemplateSyntaxError
    )
    try {
      renderPromptString("Line one\n{{ class }}", {})
    } catch (error) {
      expect(error).toMatchObject({ line: 2, column: 1 })
    }
  })

  it("rejects non-finite, cyclic, and unsupported values", () => {
    expect(() =>
      renderPromptString("{{value}}", { value: Number.NaN })
    ).toThrow(PimVariableSerializationError)
    const cyclic: unknown[] = []
    cyclic.push(cyclic)
    expect(() =>
      renderPromptString("{{value}}", {
        value: cyclic as never,
      })
    ).toThrow(PimVariableSerializationError)
    expect(() =>
      renderPromptString("{{value}}", {
        value: new Date() as never,
      })
    ).toThrow(PimVariableSerializationError)
  })
})
