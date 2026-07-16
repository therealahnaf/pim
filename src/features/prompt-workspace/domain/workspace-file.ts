import { z } from "zod"

import { BUILT_IN_SEGMENTS } from "./built-in-segments"
import { BUILT_IN_SHORTCUTS } from "./built-in-shortcuts"
import { getModel } from "./models"
import { SEPARATOR_PRESETS } from "./separators"
import type { PromptWorkspace } from "./types"

const segmentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  label: z.string().min(1),
  origin: z.enum(["built-in", "custom", "document"]),
  requestSpecific: z.boolean().optional(),
  recommendedRole: z.enum(["system", "user", "assistant"]).optional(),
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
  id: z.enum(["html", "mustache", "brackets", "markdown"]),
  label: z.string(),
  mode: z.enum(["paired", "heading"]).optional(),
  openStart: z.string(),
  openEnd: z.string(),
  closeStart: z.string(),
  closeEnd: z.string(),
  headingLevel: z.number().int().min(1).max(6).optional(),
})

export const workspaceSchema = z.object({
  schemaVersion: z.literal(1),
  content: z.string().max(2_000_000),
  commentPrefix: z.string().min(1).max(8).optional(),
  segmentLibrary: z.array(segmentSchema),
  shortcuts: z.array(shortcutSchema).optional(),
  variables: z.array(variableSchema),
  separator: separatorSchema,
  selectedProviderId: z.enum(["openai", "anthropic", "google"]).optional(),
  selectedModelId: z.string().min(1),
  lockedSegmentNames: z.array(z.string().min(1)).optional(),
})

const WORKSPACE_MARKER = "pim-workbench:v1:"
const LEGACY_WORKSPACE_MARKER = "prompt-editor-workspace:v1:"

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
  const marker = [WORKSPACE_MARKER, LEGACY_WORKSPACE_MARKER].find((item) =>
    firstLine.includes(item)
  )
  if (!marker) return null
  const markerStart = firstLine.indexOf(marker)

  const encoded = firstLine
    .slice(markerStart + marker.length)
    .replace(/\s*-->\s*$/, "")

  try {
    const parsed = workspaceSchema.safeParse(
      JSON.parse(decodeBase64Url(encoded))
    )
    if (!parsed.success) return null
    const separator = SEPARATOR_PRESETS[parsed.data.separator.id]
    const builtInsByName = new Map(
      BUILT_IN_SEGMENTS.map((segment) => [segment.name, segment])
    )
    return {
      ...parsed.data,
      commentPrefix: parsed.data.commentPrefix ?? "//",
      segmentLibrary: parsed.data.segmentLibrary.map((segment) => {
        const builtIn = builtInsByName.get(segment.name)
        return {
          ...segment,
          recommendedRole: segment.recommendedRole ?? builtIn?.recommendedRole,
          requestSpecific: segment.requestSpecific ?? builtIn?.requestSpecific,
        }
      }),
      shortcuts: parsed.data.shortcuts ?? BUILT_IN_SHORTCUTS,
      selectedProviderId:
        parsed.data.selectedProviderId ??
        getModel(parsed.data.selectedModelId).providerId,
      lockedSegmentNames: parsed.data.lockedSegmentNames ?? [],
      separator,
    }
  } catch {
    return null
  }
}

export function contentFromMarkdown(fileContent: string) {
  const hasWorkspaceMarker = [WORKSPACE_MARKER, LEGACY_WORKSPACE_MARKER].some(
    (marker) => fileContent.startsWith(`<!-- ${marker}`)
  )
  if (!hasWorkspaceMarker) return fileContent
  const newline = fileContent.indexOf("\n")
  return newline === -1 ? "" : fileContent.slice(newline + 1)
}
