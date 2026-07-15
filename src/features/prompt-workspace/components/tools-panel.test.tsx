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
        cacheFriendlyTokenCount={24}
        isCounting={false}
        isTokenEstimate={false}
        variables={[{ id: "name", name: "name" }]}
        separator={DEFAULT_SEPARATOR}
        issues={[]}
        onModelChange={vi.fn()}
        onProviderChange={vi.fn()}
        onAddVariable={onAddVariable}
        onRemoveVariable={vi.fn()}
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

  it("shows only official provider guidance and removes variables", async () => {
    const user = userEvent.setup()
    const onRemoveVariable = vi.fn()
    render(
      <ToolsPanel
        idPrefix="test-removal"
        model={DEFAULT_MODEL}
        providerId="openai"
        tokenCount={42}
        cacheFriendlyTokenCount={24}
        isCounting={false}
        isTokenEstimate={false}
        variables={[{ id: "name", name: "name" }]}
        separator={DEFAULT_SEPARATOR}
        issues={[]}
        onModelChange={vi.fn()}
        onProviderChange={vi.fn()}
        onAddVariable={vi.fn()}
        onRemoveVariable={onRemoveVariable}
        onSeparatorChange={() => true}
        onCopyFixRequest={vi.fn()}
      />
    )

    expect(
      screen.getByRole("link", { name: "Official guidance" })
    ).toHaveAttribute("href", expect.stringContaining("openai.com"))
    expect(
      screen.queryByText(/Structured sections with reusable instructions/)
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "Remove name variable" })
    )
    expect(onRemoveVariable).toHaveBeenCalledWith("name")
  })
})
