import { createRef } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { VimModeBar } from "./vim-mode-bar"

describe("VimModeBar", () => {
  it("exposes an accessible opt-in toggle", async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()

    render(
      <VimModeBar
        isEnabled={false}
        status="disabled"
        statusRef={createRef<HTMLDivElement>()}
        onToggle={onToggle}
      />
    )

    expect(screen.getByText("Standard keybindings")).toBeVisible()
    expect(
      screen.getByRole("switch", { name: "Enable Vim mode" })
    ).not.toBeChecked()

    await user.click(screen.getByRole("switch", { name: "Enable Vim mode" }))
    expect(onToggle).toHaveBeenCalledOnce()
  })

  it("makes adapter failures visible without disabling the editor", () => {
    render(
      <VimModeBar
        isEnabled
        status="error"
        statusRef={createRef<HTMLDivElement>()}
        onToggle={vi.fn()}
      />
    )

    expect(screen.getByRole("alert")).toHaveTextContent("Vim failed to start")
    expect(
      screen.getByRole("switch", { name: "Disable Vim mode" })
    ).toBeChecked()
  })
})
