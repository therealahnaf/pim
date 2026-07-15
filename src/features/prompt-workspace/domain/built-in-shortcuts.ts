import type { PromptShortcut } from "./types"

const shortcutTexts = [
  "IMPORTANT. The following instruction is a MUST:",
  "DO NOT at any cost do the following:",
  "ALWAYS DO the following:",
] as const

export const BUILT_IN_SHORTCUTS: PromptShortcut[] = shortcutTexts.map(
  (text, index) => ({
    id: `built-in-shortcut:${index + 1}`,
    text,
    origin: "built-in",
  })
)
