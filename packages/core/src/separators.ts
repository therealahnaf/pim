import type { SeparatorDefinition, SeparatorId } from "./types"

export const SEPARATOR_PRESETS: Record<SeparatorId, SeparatorDefinition> = {
  html: {
    id: "html",
    label: "HTML",
    mode: "paired",
    openStart: "<",
    openEnd: ">",
    closeStart: "</",
    closeEnd: ">",
  },
  mustache: {
    id: "mustache",
    label: "Mustache",
    mode: "paired",
    openStart: "{{#",
    openEnd: "}}",
    closeStart: "{{/",
    closeEnd: "}}",
  },
  brackets: {
    id: "brackets",
    label: "Brackets",
    mode: "paired",
    openStart: "[[",
    openEnd: "]]",
    closeStart: "[[/",
    closeEnd: "]]",
  },
  markdown: {
    id: "markdown",
    label: "Markdown headings",
    mode: "heading",
    openStart: "## ",
    openEnd: "",
    closeStart: "",
    closeEnd: "",
    headingLevel: 2,
  },
}

export const DEFAULT_SEPARATOR = SEPARATOR_PRESETS.html

export function formatOpening(name: string, separator: SeparatorDefinition) {
  if (separator.mode === "heading") {
    const title = name
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (character) => character.toUpperCase())
    return `${"#".repeat(separator.headingLevel ?? 2)} ${title}`
  }
  return `${separator.openStart}${name}${separator.openEnd}`
}

export function formatClosing(name: string, separator: SeparatorDefinition) {
  if (separator.mode === "heading") return ""
  return `${separator.closeStart}${name}${separator.closeEnd}`
}
