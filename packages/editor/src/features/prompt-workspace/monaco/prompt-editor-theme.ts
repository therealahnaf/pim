import type { editor } from "monaco-editor"

type Monaco = typeof import("monaco-editor/esm/vs/editor/editor.api.js")

export const PROMPT_EDITOR_THEME_NAMES = {
  light: "prompt-ide-light",
  dark: "prompt-ide-dark",
} as const

export interface PromptEditorPalette {
  background: string
  foreground: string
  card: string
  popover: string
  muted: string
  mutedForeground: string
  primary: string
  border: string
  input: string
  ring: string
  destructive: string
  variable: string
}

const FALLBACK_PALETTES: Record<"light" | "dark", PromptEditorPalette> = {
  light: {
    background: "#ffffff",
    foreground: "#222527",
    card: "#ffffff",
    popover: "#ffffff",
    muted: "#f1f4f4",
    mutedForeground: "#70858b",
    primary: "#286d7f",
    border: "#e5e9e9",
    input: "#e5e9e9",
    ring: "#a9b0b2",
    destructive: "#dc2626",
    variable: "#2d8295",
  },
  dark: {
    background: "#232527",
    foreground: "#f8faf9",
    card: "#303638",
    popover: "#303638",
    muted: "#3a4144",
    mutedForeground: "#84999f",
    primary: "#275c69",
    border: "#ffffff1a",
    input: "#ffffff26",
    ring: "#70858b",
    destructive: "#f87171",
    variable: "#4cb1c4",
  },
}

function byteToHex(value: number) {
  return value.toString(16).padStart(2, "0")
}

function cssColorToHex(value: string, fallback: string) {
  const canvas = document.createElement("canvas")
  canvas.width = 1
  canvas.height = 1
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context || !value.trim()) return fallback

  context.clearRect(0, 0, 1, 1)
  context.fillStyle = value.trim()
  context.fillRect(0, 0, 1, 1)
  const [red = 0, green = 0, blue = 0, alpha = 255] = context.getImageData(
    0,
    0,
    1,
    1
  ).data
  const opacity = alpha < 255 ? byteToHex(alpha) : ""
  return `#${byteToHex(red)}${byteToHex(green)}${byteToHex(blue)}${opacity}`
}

function readPalette(mode: "light" | "dark") {
  const root = document.documentElement
  root.classList.toggle("dark", mode === "dark")
  const styles = getComputedStyle(root)
  const fallback = FALLBACK_PALETTES[mode]
  const color = (name: string, fallbackColor: string) =>
    cssColorToHex(styles.getPropertyValue(name), fallbackColor)

  return {
    background: color("--background", fallback.background),
    foreground: color("--foreground", fallback.foreground),
    card: color("--card", fallback.card),
    popover: color("--popover", fallback.popover),
    muted: color("--muted", fallback.muted),
    mutedForeground: color("--muted-foreground", fallback.mutedForeground),
    primary: color("--primary", fallback.primary),
    border: color("--border", fallback.border),
    input: color("--input", fallback.input),
    ring: color("--ring", fallback.ring),
    destructive: color("--destructive", fallback.destructive),
    variable: color("--sidebar-primary", fallback.variable),
  } satisfies PromptEditorPalette
}

function withAlpha(color: string, opacity: number) {
  const opaque = color.length === 9 ? color.slice(0, 7) : color
  return `${opaque}${byteToHex(Math.round(opacity * 255))}`
}

export function createPromptEditorTheme(
  mode: "light" | "dark",
  palette: PromptEditorPalette
): editor.IStandaloneThemeData {
  const dark = mode === "dark"
  return {
    base: dark ? "vs-dark" : "vs",
    inherit: true,
    rules: [
      { token: "", foreground: palette.foreground.slice(1) },
      {
        token: "comment",
        foreground: palette.mutedForeground.slice(1, 7),
        fontStyle: "italic",
      },
      {
        token: "tag",
        foreground: palette.primary.slice(1, 7),
        fontStyle: "bold",
      },
      {
        token: "variable.predefined",
        foreground: palette.variable.slice(1, 7),
      },
    ],
    colors: {
      "editor.background": palette.background,
      "editor.foreground": palette.foreground,
      "editorGutter.background": palette.background,
      "editorLineNumber.foreground": palette.mutedForeground,
      "editorLineNumber.activeForeground": palette.foreground,
      "editorCursor.foreground": palette.primary,
      "editor.lineHighlightBackground": withAlpha(
        palette.muted,
        dark ? 0.5 : 0.7
      ),
      "editor.selectionBackground": withAlpha(
        palette.primary,
        dark ? 0.55 : 0.35
      ),
      "editor.inactiveSelectionBackground": withAlpha(palette.primary, 0.22),
      "editor.selectionHighlightBackground": withAlpha(palette.primary, 0.18),
      "editor.wordHighlightBackground": withAlpha(palette.primary, 0.16),
      "editor.wordHighlightStrongBackground": withAlpha(palette.primary, 0.25),
      "editor.findMatchBackground": withAlpha(palette.primary, 0.42),
      "editor.findMatchHighlightBackground": withAlpha(palette.primary, 0.2),
      "editorWhitespace.foreground": palette.border,
      "editorIndentGuide.background1": palette.border,
      "editorIndentGuide.activeBackground1": palette.ring,
      "editorBracketMatch.background": withAlpha(palette.primary, 0.2),
      "editorBracketMatch.border": palette.primary,
      "editorError.foreground": palette.destructive,
      "editorWarning.foreground": palette.primary,
      "editorInfo.foreground": palette.variable,
      "editorWidget.background": palette.popover,
      "editorWidget.foreground": palette.foreground,
      "editorWidget.border": palette.border,
      "editorHoverWidget.background": palette.popover,
      "editorHoverWidget.border": palette.border,
      "editorSuggestWidget.background": palette.popover,
      "editorSuggestWidget.border": palette.border,
      "editorSuggestWidget.foreground": palette.foreground,
      "editorSuggestWidget.focusHighlightForeground": palette.variable,
      "editorSuggestWidget.highlightForeground": palette.primary,
      "editorSuggestWidget.selectedBackground": palette.muted,
      "input.background": palette.input,
      "input.foreground": palette.foreground,
      "input.border": palette.border,
      focusBorder: palette.ring,
      "list.activeSelectionBackground": palette.muted,
      "list.hoverBackground": withAlpha(palette.muted, 0.65),
      "scrollbarSlider.background": withAlpha(palette.mutedForeground, 0.22),
      "scrollbarSlider.hoverBackground": withAlpha(
        palette.mutedForeground,
        0.34
      ),
      "scrollbarSlider.activeBackground": withAlpha(
        palette.mutedForeground,
        0.46
      ),
      "editorOverviewRuler.border": "#00000000",
      "editor.foldBackground": withAlpha(palette.primary, 0.1),
      "editorGutter.foldingControlForeground": palette.mutedForeground,
    },
  }
}

export function registerPromptEditorThemes(monaco: Monaco) {
  const root = document.documentElement
  const wasDark = root.classList.contains("dark")

  try {
    const lightPalette = readPalette("light")
    const darkPalette = readPalette("dark")
    monaco.editor.defineTheme(
      PROMPT_EDITOR_THEME_NAMES.light,
      createPromptEditorTheme("light", lightPalette)
    )
    monaco.editor.defineTheme(
      PROMPT_EDITOR_THEME_NAMES.dark,
      createPromptEditorTheme("dark", darkPalette)
    )
  } finally {
    root.classList.toggle("dark", wasDark)
  }
}
