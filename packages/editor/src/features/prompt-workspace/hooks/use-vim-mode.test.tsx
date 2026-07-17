import { useRef } from "react"
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react"
import type { editor } from "monaco-editor"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useVimMode, useVimModePreference } from "./use-vim-mode"

const { disposeVimMode, initVimMode } = vi.hoisted(() => ({
  disposeVimMode: vi.fn(),
  initVimMode: vi.fn(() => ({ dispose: disposeVimMode })),
}))

vi.mock("monaco-vim", () => ({ initVimMode }))

const editorInstance = {
  focus: vi.fn(),
} as unknown as editor.IStandaloneCodeEditor

function VimModeHarness({
  isEnabled,
  resetRevision = 0,
}: {
  isEnabled: boolean
  resetRevision?: number
}) {
  const statusRef = useRef<HTMLDivElement>(null)
  const status = useVimMode(editorInstance, isEnabled, statusRef, resetRevision)

  return (
    <div>
      <div ref={statusRef} />
      <output>{status}</output>
    </div>
  )
}

describe("useVimMode", () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.clearAllMocks()
  })

  it("persists the opt-in preference", () => {
    const { result } = renderHook(() => useVimModePreference())

    expect(result.current[0]).toBe(false)
    act(() => result.current[1](true))
    expect(result.current[0]).toBe(true)
    expect(window.localStorage.getItem("prompt-workspace:vim-mode")).toBe(
      "true"
    )
  })

  it("initializes, resets, and disposes the adapter", async () => {
    const { rerender } = render(<VimModeHarness isEnabled />)

    await waitFor(() => expect(screen.getByText("ready")).toBeVisible())
    expect(initVimMode).toHaveBeenCalledOnce()
    expect(editorInstance.focus).toHaveBeenCalledOnce()

    rerender(<VimModeHarness isEnabled resetRevision={1} />)
    await waitFor(() => expect(initVimMode).toHaveBeenCalledTimes(2))
    expect(disposeVimMode).toHaveBeenCalledOnce()

    rerender(<VimModeHarness isEnabled={false} resetRevision={1} />)
    await waitFor(() => expect(screen.getByText("disabled")).toBeVisible())
    expect(disposeVimMode).toHaveBeenCalledTimes(2)
  })
})
