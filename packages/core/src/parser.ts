import { isValidSegmentName, toSegmentName } from "./validation"
import type {
  ParseResult,
  PromptDiagnostic,
  SeparatorDefinition,
  TextRange,
} from "./types"

interface LineInfo {
  number: number
  text: string
  startOffset: number
  endOffset: number
  endIncludingBreak: number
}

interface BoundaryMatch {
  name: string
  range: TextRange
}

function splitLines(content: string): LineInfo[] {
  const lines: LineInfo[] = []
  let start = 0
  let number = 1

  while (start < content.length) {
    const newline = content.indexOf("\n", start)
    if (newline === -1) {
      lines.push({
        number,
        text: content.slice(start),
        startOffset: start,
        endOffset: content.length,
        endIncludingBreak: content.length,
      })
      break
    }

    const hasCarriageReturn = newline > start && content[newline - 1] === "\r"
    const endOffset = hasCarriageReturn ? newline - 1 : newline
    lines.push({
      number,
      text: content.slice(start, endOffset),
      startOffset: start,
      endOffset,
      endIncludingBreak: newline + 1,
    })
    start = newline + 1
    number += 1
  }

  if (content.length === 0 || content.endsWith("\n")) {
    lines.push({
      number,
      text: "",
      startOffset: content.length,
      endOffset: content.length,
      endIncludingBreak: content.length,
    })
  }

  return lines
}

function trimmedLine(line: LineInfo) {
  const value = line.text.trim()
  const leading = line.text.indexOf(value)
  return { value, leading: leading === -1 ? 0 : leading }
}

function lineRange(
  line: LineInfo,
  leading = 0,
  length = line.text.length
): TextRange {
  const safeLength = Math.max(length, 1)
  return {
    startOffset: line.startOffset + leading,
    endOffset: Math.min(
      line.startOffset + leading + safeLength,
      line.endOffset
    ),
    startLine: line.number,
    startColumn: leading + 1,
    endLine: line.number,
    endColumn: leading + safeLength + 1,
  }
}

function matchBoundary(
  line: LineInfo,
  startToken: string,
  endToken: string
): BoundaryMatch | null {
  const { value, leading } = trimmedLine(line)
  if (!value.startsWith(startToken) || !value.endsWith(endToken)) return null
  if (value.length < startToken.length + endToken.length) return null

  const name = value.slice(startToken.length, value.length - endToken.length)
  if (!isValidSegmentName(name)) return null

  return { name, range: lineRange(line, leading, value.length) }
}

function potentialBoundaryDiagnostic(
  line: LineInfo,
  separator: SeparatorDefinition
): PromptDiagnostic | null {
  const { value, leading } = trimmedLine(line)
  const startsClosing = value.startsWith(separator.closeStart)
  const startsOpening = value.startsWith(separator.openStart)
  if (!startsClosing && !startsOpening) return null

  const endToken = startsClosing ? separator.closeEnd : separator.openEnd
  const startToken = startsClosing ? separator.closeStart : separator.openStart

  if (!value.endsWith(endToken)) {
    if (!value.includes(endToken)) {
      return {
        code: "incomplete-boundary",
        severity: "error",
        message: `Incomplete separator. Expected ${endToken}.`,
        range: lineRange(line, leading, value.length),
      }
    }
    return null
  }

  const name = value.slice(startToken.length, value.length - endToken.length)
  const containsNestedTokens =
    name.includes(separator.openEnd) || name.includes(separator.closeStart)
  if (!containsNestedTokens && !isValidSegmentName(name)) {
    return {
      code: "invalid-name",
      severity: "error",
      message: name
        ? "Segment names must start with a letter and contain only letters, numbers, underscores, or hyphens."
        : "Segment name cannot be empty.",
      range: lineRange(line, leading, value.length),
    }
  }

  return null
}

function parseMarkdownPrompt(content: string): ParseResult {
  const lines = splitLines(content)
  const headings = lines.flatMap((line) => {
    const match = line.text.match(/^(\s*)(#{1,6})\s+(.+?)\s*$/)
    if (!match) return []
    const name = toSegmentName(match[3] ?? "")
    if (!isValidSegmentName(name)) return []
    return [
      {
        line,
        level: match[2]?.length ?? 1,
        name,
        committed: line.endIncludingBreak > line.endOffset,
        range: lineRange(line, match[1]?.length ?? 0, line.text.trim().length),
      },
    ]
  })
  const occurrences = new Map<string, number>()
  const segments: ParseResult["segments"] = headings.map((heading, index) => {
    const nextBoundary = headings
      .slice(index + 1)
      .find((candidate) => candidate.level <= heading.level)
    const endOffset = nextBoundary?.line.startOffset ?? content.length
    const endLine = nextBoundary
      ? Math.max(heading.line.number, nextBoundary.line.number - 1)
      : (lines.at(-1)?.number ?? heading.line.number)
    const occurrence = (occurrences.get(heading.name) ?? 0) + 1
    occurrences.set(heading.name, occurrence)

    return {
      key: `${heading.name}:${occurrence}`,
      name: heading.name,
      openingRange: heading.range,
      bodyRange: {
        startOffset: heading.line.endIncludingBreak,
        endOffset,
        startLine: heading.line.number + 1,
        startColumn: 1,
        endLine,
        endColumn: 1,
      },
      fullRange: {
        startOffset: heading.line.startOffset,
        endOffset,
        startLine: heading.line.number,
        startColumn: 1,
        endLine,
        endColumn: 1,
      },
      headingLevel: heading.level,
    }
  })

  return {
    segments,
    diagnostics: [],
    discoveredNames: [
      ...new Set(
        headings
          .filter((heading) => heading.committed)
          .map((heading) => heading.name)
      ),
    ],
  }
}

export function parsePrompt(
  content: string,
  separator: SeparatorDefinition
): ParseResult {
  if (separator.mode === "heading") return parseMarkdownPrompt(content)
  const lines = splitLines(content)
  const segments: ParseResult["segments"] = []
  const diagnostics: PromptDiagnostic[] = []
  const discoveredNames = new Set<string>()
  const occurrences = new Map<string, number>()
  let active: { name: string; line: LineInfo; range: TextRange } | null = null

  for (const line of lines) {
    const closing = matchBoundary(
      line,
      separator.closeStart,
      separator.closeEnd
    )
    const opening = closing
      ? null
      : matchBoundary(line, separator.openStart, separator.openEnd)

    if (closing) {
      if (!active) {
        diagnostics.push({
          code: "unexpected-close",
          severity: "error",
          message: `Closing separator for ${closing.name} has no matching opener.`,
          range: closing.range,
        })
        continue
      }

      if (active.name !== closing.name) {
        diagnostics.push({
          code: "mismatched-close",
          severity: "error",
          message: `Expected ${separator.closeStart}${active.name}${separator.closeEnd}.`,
          range: closing.range,
        })
        continue
      }

      const occurrence = (occurrences.get(active.name) ?? 0) + 1
      occurrences.set(active.name, occurrence)
      segments.push({
        key: `${active.name}:${occurrence}`,
        name: active.name,
        openingRange: active.range,
        bodyRange: {
          startOffset: active.line.endIncludingBreak,
          endOffset: line.startOffset,
          startLine: active.line.number + 1,
          startColumn: 1,
          endLine: line.number,
          endColumn: 1,
        },
        closingRange: closing.range,
        fullRange: {
          startOffset: active.line.startOffset,
          endOffset: line.endIncludingBreak,
          startLine: active.line.number,
          startColumn: 1,
          endLine: line.number,
          endColumn: line.text.length + 1,
        },
      })
      active = null
      continue
    }

    if (opening) {
      discoveredNames.add(opening.name)
      if (active) {
        diagnostics.push({
          code: "nested-segment",
          severity: "error",
          message: `Nested segment ${opening.name} is not supported. Close ${active.name} first.`,
          range: opening.range,
        })
        continue
      }
      active = { name: opening.name, line, range: opening.range }
      continue
    }

    const potentialDiagnostic = potentialBoundaryDiagnostic(line, separator)
    if (potentialDiagnostic) diagnostics.push(potentialDiagnostic)
  }

  if (active) {
    diagnostics.push({
      code: "unclosed-segment",
      severity: "error",
      message: `Segment ${active.name} is not closed. Expected ${separator.closeStart}${active.name}${separator.closeEnd}.`,
      range: active.range,
    })
  }

  return {
    segments,
    diagnostics,
    discoveredNames: [...discoveredNames],
  }
}

export function getLineStartOffset(content: string, lineNumber: number) {
  const lines = splitLines(content)
  if (lineNumber > lines.length) return content.length
  const line = lines[Math.max(0, Math.min(lineNumber - 1, lines.length - 1))]
  return line?.startOffset ?? content.length
}

export function detectLineEnding(content: string) {
  return content.includes("\r\n") ? "\r\n" : "\n"
}
