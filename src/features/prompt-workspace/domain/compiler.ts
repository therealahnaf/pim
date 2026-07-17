import type { ParsedSegment } from "./types"

export const COMMENT_PREFIX = "//"

function isCommentLine(line: string, commentPrefix: string) {
  return line.trimStart().startsWith(commentPrefix)
}

export function compilePrompt(content: string, commentPrefix = COMMENT_PREFIX) {
  return content
    .split(/(?<=\n)/)
    .filter((line) => !isCommentLine(line.replace(/\r?\n$/, ""), commentPrefix))
    .join("")
}

export function compileSegment(
  content: string,
  segment: ParsedSegment,
  commentPrefix = COMMENT_PREFIX
) {
  return compilePrompt(
    content.slice(segment.fullRange.startOffset, segment.fullRange.endOffset),
    commentPrefix
  )
}
