import { describe, expect, it } from "vitest"

import {
  createPromptEditorTheme,
  type PromptEditorPalette,
} from "./prompt-editor-theme"

const palette: PromptEditorPalette = {
  background: "#101214",
  foreground: "#f5f7f8",
  card: "#171a1d",
  popover: "#171a1d",
  muted: "#252a2e",
  mutedForeground: "#8d9aa1",
  primary: "#34798a",
  border: "#ffffff1a",
  input: "#ffffff26",
  ring: "#70858b",
  destructive: "#f87171",
  variable: "#4cb1c4",
}

describe("createPromptEditorTheme", () => {
  it("maps the semantic palette to editor chrome and prompt tokens", () => {
    const theme = createPromptEditorTheme("dark", palette)

    expect(theme.base).toBe("vs-dark")
    expect(theme.colors["editor.background"]).toBe(palette.background)
    expect(theme.colors["editorCursor.foreground"]).toBe(palette.primary)
    expect(theme.colors["editorWidget.background"]).toBe(palette.popover)
    expect(theme.rules).toContainEqual(
      expect.objectContaining({ token: "tag", foreground: "34798a" })
    )
    expect(theme.rules).toContainEqual(
      expect.objectContaining({
        token: "variable.predefined",
        foreground: "4cb1c4",
      })
    )
  })
})
