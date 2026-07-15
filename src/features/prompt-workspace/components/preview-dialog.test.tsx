import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { PreviewDialog } from "./preview-dialog"

describe("PreviewDialog", () => {
  it("shows the exact prompt, model, tokens, and diagnostic count", () => {
    render(
      <PreviewDialog
        open
        onOpenChange={vi.fn()}
        content={"<role>\nHello\n</role>"}
        modelLabel="GPT-4.1 nano"
        tokenCount={9}
        isTokenEstimate={false}
        diagnosticCount={1}
      />
    )

    expect(
      screen.getByRole("dialog", { name: "Prompt preview" })
    ).toBeInTheDocument()
    expect(
      screen.getByText((_, element) => element?.tagName === "PRE").textContent
    ).toBe("<role>\nHello\n</role>")
    expect(screen.getByText("1 issue")).toBeInTheDocument()
    expect(screen.getByText(/GPT-4.1 nano · 9 tokens/)).toBeInTheDocument()
  })
})
