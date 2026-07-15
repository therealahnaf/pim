import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { DEFAULT_MODEL } from "../domain/models"
import { DEFAULT_SEPARATOR } from "../domain/separators"
import { ToolsPanel } from "./tools-panel"

describe("ToolsPanel", () => {
  it("validates and creates Python-compatible variables", async () => {
    const user = userEvent.setup()
    const onAddVariable = vi.fn()
    render(
      <ToolsPanel
        idPrefix="test"
        model={DEFAULT_MODEL}
        providerId="openai"
        tokenCount={42}
        isCounting={false}
        isTokenEstimate={false}
        variables={[{ id: "name", name: "name" }]}
        separator={DEFAULT_SEPARATOR}
        duplicateIssues={[]}
        onModelChange={vi.fn()}
        onProviderChange={vi.fn()}
        onAddVariable={onAddVariable}
        onSeparatorChange={() => true}
        onCopyFixRequest={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Add variable" }))
    const input = screen.getByRole("textbox", { name: "Variable name" })
    await user.type(input, "2name")
    await user.click(screen.getByRole("button", { name: "Add" }))
    expect(screen.getByText(/Use a Python identifier/)).toBeInTheDocument()

    await user.clear(input)
    await user.type(input, "customer_id")
    await user.click(screen.getByRole("button", { name: "Add" }))
    expect(onAddVariable).toHaveBeenCalledWith("customer_id")
  })
})
