import { detectLineEnding, getLineStartOffset, parsePrompt } from "./parser"
import { formatClosing, formatOpening } from "./separators"
import type { ParseResult, SeparatorDefinition } from "./types"

export interface TextTransaction {
  content: string
  caretOffset: number
}

export function allocateInstanceName(
  baseName: string,
  names: Iterable<string>
) {
  const used = new Set(names)
  let index = 1
  while (used.has(`${baseName}_${index}`)) index += 1
  return `${baseName}_${index}`
}

function endsWithLineBreak(value: string) {
  return value.endsWith("\n") || value.endsWith("\r")
}

function startsWithLineBreak(value: string) {
  return value.startsWith("\n") || value.startsWith("\r")
}

function snapInsertionLine(parseResult: ParseResult, lineNumber: number) {
  const containing = parseResult.segments.find(
    (segment) =>
      lineNumber > segment.fullRange.startLine &&
      lineNumber <= segment.fullRange.endLine
  )
  return containing ? containing.fullRange.endLine + 1 : lineNumber
}

export function insertSegmentAtLine(
  content: string,
  baseName: string,
  lineNumber: number,
  separator: SeparatorDefinition
): TextTransaction & { instanceName: string } {
  const parsed = parsePrompt(content, separator)
  const usedNames = new Set([
    ...parsed.discoveredNames,
    ...parsed.segments.map((segment) => segment.name),
  ])
  const instanceName = allocateInstanceName(baseName, usedNames)
  const eol = detectLineEnding(content)
  const insertionLine = snapInsertionLine(parsed, lineNumber)
  const offset = getLineStartOffset(content, insertionLine)
  const before = content.slice(0, offset)
  const after = content.slice(offset)
  const prefix = before && !endsWithLineBreak(before) ? eol : ""
  const suffix = after && !startsWithLineBreak(after) ? eol : ""
  const opening = formatOpening(instanceName, separator)
  const block =
    separator.mode === "heading"
      ? `${opening}${eol}${eol}`
      : `${opening}${eol}${eol}${formatClosing(instanceName, separator)}`
  const inserted = `${prefix}${block}${suffix}`

  return {
    content: `${before}${inserted}${after}`,
    caretOffset: offset + prefix.length + opening.length + eol.length,
    instanceName,
  }
}

export function moveSegmentToLine(
  content: string,
  sourceKey: string,
  targetLine: number,
  separator: SeparatorDefinition
): TextTransaction | null {
  const parsed = parsePrompt(content, separator)
  const source = parsed.segments.find((segment) => segment.key === sourceKey)
  if (!source) return null
  if (
    targetLine >= source.fullRange.startLine &&
    targetLine <= source.fullRange.endLine + 1
  ) {
    return null
  }

  const targetSegment = parsed.segments.find(
    (segment) =>
      segment.key !== sourceKey && segment.fullRange.startLine >= targetLine
  )
  let targetOffset = targetSegment?.fullRange.startOffset ?? content.length
  const block = content.slice(
    source.fullRange.startOffset,
    source.fullRange.endOffset
  )
  const withoutSource =
    content.slice(0, source.fullRange.startOffset) +
    content.slice(source.fullRange.endOffset)

  if (targetOffset > source.fullRange.startOffset) {
    targetOffset -= source.fullRange.endOffset - source.fullRange.startOffset
  }

  const eol = detectLineEnding(content)
  const before = withoutSource.slice(0, targetOffset)
  const after = withoutSource.slice(targetOffset)
  const prefix = before && !endsWithLineBreak(before) ? eol : ""
  const suffix =
    after && !startsWithLineBreak(after) && !endsWithLineBreak(block) ? eol : ""
  const inserted = `${prefix}${block}${suffix}`

  return {
    content: `${before}${inserted}${after}`,
    caretOffset: targetOffset + prefix.length,
  }
}

export function migrateSeparators(
  content: string,
  from: SeparatorDefinition,
  to: SeparatorDefinition
) {
  if (from.id === to.id) return content
  const parsed = parsePrompt(content, from)
  if (
    parsed.diagnostics.some((diagnostic) => diagnostic.severity === "error")
  ) {
    return null
  }

  if (
    from.mode === "heading" &&
    parsed.segments.some(
      (segment) => segment.headingLevel !== (from.headingLevel ?? 2)
    )
  ) {
    return null
  }

  const replacements = parsed.segments
    .flatMap((segment) => {
      const opening = {
        start: segment.openingRange.startOffset,
        end: segment.openingRange.endOffset,
        value: formatOpening(segment.name, to),
      }
      if (to.mode === "heading") {
        return segment.closingRange
          ? [
              opening,
              {
                start: segment.closingRange.startOffset,
                end: segment.closingRange.endOffset,
                value: "",
              },
            ]
          : [opening]
      }

      if (!segment.closingRange) {
        const eol = detectLineEnding(content)
        const needsLeadingBreak =
          segment.fullRange.endOffset > 0 &&
          !endsWithLineBreak(content.slice(0, segment.fullRange.endOffset))
        return [
          opening,
          {
            start: segment.fullRange.endOffset,
            end: segment.fullRange.endOffset,
            value: `${needsLeadingBreak ? eol : ""}${formatClosing(segment.name, to)}${eol}`,
          },
        ]
      }

      return [
        opening,
        {
          start: segment.closingRange.startOffset,
          end: segment.closingRange.endOffset,
          value: formatClosing(segment.name, to),
        },
      ]
    })
    .sort(
      (left, right) =>
        right.start - left.start ||
        right.end - right.start - (left.end - left.start)
    )

  return replacements.reduce(
    (result, replacement) =>
      result.slice(0, replacement.start) +
      replacement.value +
      result.slice(replacement.end),
    content
  )
}
