import type { ParseResult, SegmentDefinition } from "./types"

export interface CacheFriendlyPrefix {
  endOffset: number
  endLine: number
  hasDynamicBoundary: boolean
}

export function findCacheFriendlyPrefix(
  content: string,
  parsed: ParseResult,
  segmentLibrary: SegmentDefinition[],
  commentPrefix = "//"
): CacheFriendlyPrefix {
  const requestSpecificNames = new Set(
    segmentLibrary
      .filter((segment) => segment.requestSpecific)
      .map((segment) => segment.name)
  )
  const firstRequestSegment = parsed.segments.find((segment) =>
    requestSpecificNames.has(segment.name.replace(/_\d+$/, ""))
  )
  const firstVariableOffset = Array.from(
    content.matchAll(
      /@[A-Za-z_][A-Za-z0-9_]*|\{\{\s*[A-Za-z_][A-Za-z0-9_]*\s*\}\}/g
    )
  ).find((match) => {
    const offset = match.index ?? 0
    const lineStart = content.lastIndexOf("\n", offset - 1) + 1
    const lineEnd = content.indexOf("\n", offset)
    const line = content.slice(
      lineStart,
      lineEnd === -1 ? content.length : lineEnd
    )
    return !line.trimStart().startsWith(commentPrefix)
  })?.index
  const candidates = [
    firstVariableOffset !== undefined ? firstVariableOffset : content.length,
    firstRequestSegment?.fullRange.startOffset ?? content.length,
  ]
  const endOffset = Math.min(...candidates)
  const endLine = content.slice(0, endOffset).split("\n").length

  return {
    endOffset,
    endLine,
    hasDynamicBoundary: endOffset < content.length,
  }
}
