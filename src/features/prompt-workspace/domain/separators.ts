import type { SeparatorDefinition, SeparatorId } from "./types"

export const SEPARATOR_PRESETS: Record<SeparatorId, SeparatorDefinition> = {
  html: {
    id: "html",
    label: "HTML",
    openStart: "<",
    openEnd: ">",
    closeStart: "</",
    closeEnd: ">",
  },
  mustache: {
    id: "mustache",
    label: "Mustache",
    openStart: "{{#",
    openEnd: "}}",
    closeStart: "{{/",
    closeEnd: "}}",
  },
  brackets: {
    id: "brackets",
    label: "Brackets",
    openStart: "[[",
    openEnd: "]]",
    closeStart: "[[/",
    closeEnd: "]]",
  },
}

export const DEFAULT_SEPARATOR = SEPARATOR_PRESETS.html

export function formatOpening(name: string, separator: SeparatorDefinition) {
  return `${separator.openStart}${name}${separator.openEnd}`
}

export function formatClosing(name: string, separator: SeparatorDefinition) {
  return `${separator.closeStart}${name}${separator.closeEnd}`
}
