import type { ParsedSegment } from "./types"

export const COMMENT_PREFIX = "//"

function isCommentLine(line: string) {
  return line.trimStart().startsWith(COMMENT_PREFIX)
}

export function compilePrompt(content: string) {
  return content
    .split(/(?<=\n)/)
    .filter((line) => !isCommentLine(line.replace(/\r?\n$/, "")))
    .join("")
}

export function compileSegment(content: string, segment: ParsedSegment) {
  return compilePrompt(
    content.slice(segment.fullRange.startOffset, segment.fullRange.endOffset)
  )
}
