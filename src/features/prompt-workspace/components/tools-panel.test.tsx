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

  it("selects compiler output without changing PIM source boundaries", async () => {
    const user = userEvent.setup()
    const onCompilerTargetChange = vi.fn()
    render(
      <ToolsPanel
        idPrefix="test-pim"
        model={DEFAULT_MODEL}
        providerId="openai"
        tokenCount={42}
        cacheFriendlyTokenCount={24}
        isCounting={false}
        isTokenEstimate={false}
        variables={[]}
        separator={{
          id: "markdown",
          label: "Markdown headings",
          mode: "heading",
          openStart: "## ",
          openEnd: "",
          closeStart: "",
          closeEnd: "",
          headingLevel: 2,
        }}
        issues={[]}
        isPimSource
        compilerTargets={[
          { id: "markdown", format: "markdown" },
          { id: "xml", format: "xml" },
        ]}
        selectedCompilerTarget="markdown"
        onCompilerTargetChange={onCompilerTargetChange}
        onModelChange={vi.fn()}
        onProviderChange={vi.fn()}
        onAddVariable={vi.fn()}
        onRemoveVariable={vi.fn()}
        onSeparatorChange={() => true}
        onCopyFixRequest={vi.fn()}
      />
    )

    expect(
      screen.getByRole("combobox", { name: "Source boundaries" })
    ).toBeDisabled()
    await user.click(screen.getByRole("combobox", { name: "Compile target" }))
    await user.click(await screen.findByRole("option", { name: "xml · XML" }))
    expect(onCompilerTargetChange).toHaveBeenCalledWith("xml")
  })
})
