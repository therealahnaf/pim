import { z } from "zod"

import { BUILT_IN_SHORTCUTS } from "./built-in-shortcuts"
import { SEPARATOR_PRESETS } from "./separators"
import type { PromptWorkspace } from "./types"

const segmentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  label: z.string().min(1),
  origin: z.enum(["built-in", "custom", "document"]),
})

const variableSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
})

const shortcutSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1),
  origin: z.enum(["built-in", "custom"]),
})

const separatorSchema = z.object({
  id: z.enum(["html", "mustache", "brackets"]),
  label: z.string(),
  openStart: z.string(),
  openEnd: z.string(),
  closeStart: z.string(),
  closeEnd: z.string(),
})

export const workspaceSchema = z.object({
  schemaVersion: z.literal(1),
  content: z.string().max(2_000_000),
  segmentLibrary: z.array(segmentSchema),
  shortcuts: z.array(shortcutSchema).optional(),
  variables: z.array(variableSchema),
  separator: separatorSchema,
  selectedModelId: z.string().min(1),
})

const WORKSPACE_MARKER = "prompt-editor-workspace:v1:"

function encodeBase64Url(value: string) {
  const bytes = new TextEncoder().encode(value)
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/")
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")
  const binary = atob(padded)
  return new TextDecoder().decode(
    Uint8Array.from(binary, (character) => character.charCodeAt(0))
  )
}

export function serializeWorkspaceMarkdown(workspace: PromptWorkspace) {
  const metadata = encodeBase64Url(JSON.stringify(workspace))
  return `<!-- ${WORKSPACE_MARKER}${metadata} -->\n${workspace.content}`
}

export function parseWorkspaceFile(
  fileContent: string
): PromptWorkspace | null {
  const firstLineEnd = fileContent.indexOf("\n")
  const firstLine =
    firstLineEnd === -1 ? fileContent : fileContent.slice(0, firstLineEnd)
  const markerStart = firstLine.indexOf(WORKSPACE_MARKER)

  if (markerStart === -1) return null
  const encoded = firstLine
    .slice(markerStart + WORKSPACE_MARKER.length)
    .replace(/\s*-->\s*$/, "")

  try {
    const parsed = workspaceSchema.safeParse(
      JSON.parse(decodeBase64Url(encoded))
    )
    if (!parsed.success) return null
    const separator = SEPARATOR_PRESETS[parsed.data.separator.id]
    return {
      ...parsed.data,
      shortcuts: parsed.data.shortcuts ?? BUILT_IN_SHORTCUTS,
      separator,
    }
  } catch {
    return null
  }
}

export function contentFromMarkdown(fileContent: string) {
  return fileContent.startsWith("<!-- prompt-editor-workspace:v1:")
    ? fileContent.slice(fileContent.indexOf("\n") + 1)
    : fileContent
}
