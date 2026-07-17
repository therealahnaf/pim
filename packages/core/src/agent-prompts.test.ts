import { describe, expect, it } from "vitest"

import {
  agentIdFromPromptPath,
  discoverAgentPrompts,
  renderPromptString,
  resolveAgentPromptPath,
} from "./agent-prompts"
import { createDefaultPimConfig } from "./pim-config"

describe("agent prompt resolution", () => {
  it("derives agent identifiers from the agents directory", () => {
    const config = createDefaultPimConfig("sample")

    expect(resolveAgentPromptPath(config, "supervisor")).toBe(
      "agents/supervisor.prompt.md"
    )
    expect(resolveAgentPromptPath(config, "support/escalation")).toBe(
      "agents/support/escalation.prompt.md"
    )
    expect(
      agentIdFromPromptPath(config, "agents/support/escalation.prompt.md")
    ).toBe("support/escalation")
    expect(resolveAgentPromptPath(config, "../outside")).toBeNull()
  })

  it("discovers agents and attaches optional stable aliases", () => {
    const config = {
      ...createDefaultPimConfig("sample"),
      agents: { lead: "agents/supervisor.prompt.md" },
    }

    expect(
      discoverAgentPrompts(config, [
        "agents/supervisor.prompt.md",
        "notes/readme.md",
      ])
    ).toEqual([
      {
        id: "supervisor",
        path: "agents/supervisor.prompt.md",
        aliases: ["lead"],
      },
    ])
  })
})

describe("prompt variable rendering", () => {
  it("renders only referenced variables and preserves ordinary text", () => {
    const result = renderPromptString(
      "Hello {{ customer_name }}. Handle {{user_request}}.",
      {
        customer_name: {
          description: "Customer name",
          required: false,
          requestSpecific: false,
          default: "Customer",
        },
        user_request: {
          description: "Current request",
          required: true,
          requestSpecific: true,
        },
        unrelated_required_value: {
          required: true,
          requestSpecific: false,
        },
      },
      { user_request: "Reset the password" }
    )

    expect(result).toEqual({
      ok: true,
      text: "Hello Customer. Handle Reset the password.",
      missing: [],
      undeclared: [],
    })
  })

  it("reports missing and undeclared references without interpreting values", () => {
    const result = renderPromptString(
      "{{missing_value}} {{unknown_value}}",
      {
        missing_value: { required: true, requestSpecific: false },
      },
      { unknown_value: "{{not_a_second_pass}}" }
    )

    expect(result.ok).toBe(false)
    expect(result.missing).toEqual(["missing_value"])
    expect(result.undeclared).toEqual(["unknown_value"])
    expect(result.text).toBe(" {{unknown_value}}")
  })
})
