import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { BUILT_IN_SEGMENTS } from "../domain/built-in-segments"
import { BUILT_IN_SHORTCUTS } from "../domain/built-in-shortcuts"
import { SegmentPanel } from "./segment-panel"

vi.mock("@dnd-kit/core", () => ({
  useDraggable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: () => undefined,
    transform: null,
    isDragging: false,
  }),
}))

describe("SegmentPanel", () => {
  beforeEach(() => vi.clearAllMocks())

  it("creates a custom segment with a stable serialized name", async () => {
    const user = userEvent.setup()
    const onAddSegment = vi.fn()
    render(
      <SegmentPanel
        segments={BUILT_IN_SEGMENTS}
        shortcuts={BUILT_IN_SHORTCUTS}
        onAddSegment={onAddSegment}
        onRemoveSegment={vi.fn()}
        onAddShortcut={vi.fn()}
        onRemoveShortcut={vi.fn()}
        sourcePrefix="test"
      />
    )

    await user.click(screen.getByRole("button", { name: "Add segment" }))
    await user.type(
      screen.getByRole("textbox", { name: "Segment name" }),
      "Audience Profile"
    )
    await user.click(
      screen.getByRole("checkbox", { name: "Request-specific segment" })
    )
    await user.click(screen.getByRole("button", { name: "Save segment" }))

    expect(onAddSegment).toHaveBeenCalledWith(
      "audience_profile",
      "Audience Profile",
      true
    )
  })

  it("does not create a duplicate segment", async () => {
    const user = userEvent.setup()
    const onAddSegment = vi.fn()
    render(
      <SegmentPanel
        segments={BUILT_IN_SEGMENTS}
        shortcuts={BUILT_IN_SHORTCUTS}
        onAddSegment={onAddSegment}
        onRemoveSegment={vi.fn()}
        onAddShortcut={vi.fn()}
        onRemoveShortcut={vi.fn()}
        sourcePrefix="test"
      />
    )

    await user.click(screen.getByRole("button", { name: "Add segment" }))
    await user.type(
      screen.getByRole("textbox", { name: "Segment name" }),
      "Role"
    )
    await user.click(screen.getByRole("button", { name: "Save segment" }))

    expect(screen.getByText("That segment already exists.")).toBeInTheDocument()
    expect(onAddSegment).not.toHaveBeenCalled()
  })

  it("shows built-in shortcuts and creates a custom shortcut", async () => {
    const user = userEvent.setup()
    const onAddShortcut = vi.fn()
    render(
      <SegmentPanel
        segments={BUILT_IN_SEGMENTS}
        shortcuts={BUILT_IN_SHORTCUTS}
        onAddSegment={vi.fn()}
        onRemoveSegment={vi.fn()}
        onAddShortcut={onAddShortcut}
        onRemoveShortcut={vi.fn()}
        sourcePrefix="test"
      />
    )

    expect(
      screen.getByRole("heading", { name: "Shortcuts" })
    ).toBeInTheDocument()
    for (const shortcut of BUILT_IN_SHORTCUTS) {
      expect(screen.getByText(shortcut.text)).toBeInTheDocument()
    }

    await user.click(screen.getByRole("button", { name: "Add shortcut" }))
    await user.type(
      screen.getByRole("textbox", { name: "Shortcut text" }),
      "CHECK the final answer twice."
    )
    await user.click(screen.getByRole("button", { name: "Save shortcut" }))

    expect(onAddShortcut).toHaveBeenCalledWith("CHECK the final answer twice.")
  })

  it("removes custom definitions and shortcuts without exposing built-in segment removal", async () => {
    const user = userEvent.setup()
    const onRemoveSegment = vi.fn()
    const onRemoveShortcut = vi.fn()
    render(
      <SegmentPanel
        segments={[
          ...BUILT_IN_SEGMENTS,
          {
            id: "segment:audience",
            name: "audience",
            label: "Audience",
            origin: "custom",
          },
        ]}
        shortcuts={BUILT_IN_SHORTCUTS}
        onAddSegment={vi.fn()}
        onRemoveSegment={onRemoveSegment}
        onAddShortcut={vi.fn()}
        onRemoveShortcut={onRemoveShortcut}
        sourcePrefix="test"
      />
    )

    expect(
      screen.queryByRole("button", { name: "Remove Role segment" })
    ).not.toBeInTheDocument()
    await user.click(
      screen.getByRole("button", { name: "Remove Audience segment" })
    )
    await user.click(
      screen.getByRole("button", {
        name: `Remove ${BUILT_IN_SHORTCUTS[0]?.text} shortcut`,
      })
    )

    expect(onRemoveSegment).toHaveBeenCalledWith("segment:audience")
    expect(onRemoveShortcut).toHaveBeenCalledWith(BUILT_IN_SHORTCUTS[0]?.id)
  })
})
