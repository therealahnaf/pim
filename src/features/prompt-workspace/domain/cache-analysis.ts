import type { ParseResult, SegmentDefinition } from "./types"

export interface CacheFriendlyPrefix {
  endOffset: number
  endLine: number
  hasDynamicBoundary: boolean
}

export function findCacheFriendlyPrefix(
  content: string,
  parsed: ParseResult,
  segmentLibrary: SegmentDefinition[]
): CacheFriendlyPrefix {
  const requestSpecificNames = new Set(
    segmentLibrary
      .filter((segment) => segment.requestSpecific)
      .map((segment) => segment.name)
  )
  const firstRequestSegment = parsed.segments.find((segment) =>
    requestSpecificNames.has(segment.name.replace(/_\d+$/, ""))
  )
  const firstVariableOffset = content.search(/@[A-Za-z_][A-Za-z0-9_]*/)
  const candidates = [
    firstVariableOffset >= 0 ? firstVariableOffset : content.length,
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
