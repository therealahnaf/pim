import type { ParseResult } from "./types"

export type DuplicateMatchKind = "exact" | "near" | "semantic"

export interface DuplicateLocation {
  segmentName: string
  line: number
  text: string
}

export interface DuplicateIssue {
  id: string
  kind: DuplicateMatchKind
  first: DuplicateLocation
  second: DuplicateLocation
  estimatedRemovableTokens: number
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "that",
  "the",
  "this",
  "to",
  "with",
  "you",
  "your",
])

function normalize(value: string) {
  return value
    .toLocaleLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function ngrams(value: string, size: number) {
  const compact = normalize(value).replace(/\s/g, "")
  const result = new Set<string>()
  for (let index = 0; index <= compact.length - size; index += 1) {
    result.add(compact.slice(index, index + size))
  }
  return result
}

function diceSimilarity(first: string, second: string) {
  const left = ngrams(first, 3)
  const right = ngrams(second, 3)
  if (!left.size || !right.size) return 0
  let intersection = 0
  for (const item of left) if (right.has(item)) intersection += 1
  return (2 * intersection) / (left.size + right.size)
}

function semanticTerms(value: string) {
  return new Set(
    normalize(value)
      .split(" ")
      .filter((term) => term.length > 2 && !STOP_WORDS.has(term))
  )
}

function jaccardSimilarity(first: string, second: string) {
  const left = semanticTerms(first)
  const right = semanticTerms(second)
  if (left.size < 3 || right.size < 3) return 0
  let intersection = 0
  for (const item of left) if (right.has(item)) intersection += 1
  const union = new Set([...left, ...right]).size
  return union ? intersection / union : 0
}

function removeQuotedMaterial(value: string) {
  return value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/"[^"\n]*"/g, " ")
    .replace(/'[^'\n]*'/g, " ")
}

function instructionUnits(
  content: string,
  parsed: ParseResult,
  commentPrefix: string
) {
  return parsed.segments.flatMap((segment) => {
    if (/examples?/i.test(segment.name)) return []
    const body = content.slice(
      segment.bodyRange.startOffset,
      segment.bodyRange.endOffset
    )
    let inFence = false
    return body.split(/\r?\n/).flatMap((line, lineIndex) => {
      if (line.trimStart().startsWith("```")) {
        inFence = !inFence
        return []
      }
      if (
        inFence ||
        line.trimStart().startsWith(commentPrefix) ||
        line.trimStart().startsWith(">")
      ) {
        return []
      }
      return removeQuotedMaterial(line)
        .split(/(?<=[.!?;])\s+/)
        .map((text) => text.trim())
        .filter((text) => normalize(text).split(" ").length >= 4)
        .map((text) => ({
          segmentName: segment.name,
          line: segment.bodyRange.startLine + lineIndex,
          text,
        }))
    })
  })
}

export function detectDuplicateInstructions(
  content: string,
  parsed: ParseResult,
  commentPrefix = "//"
): DuplicateIssue[] {
  const units = instructionUnits(content, parsed, commentPrefix)
  const issues: DuplicateIssue[] = []

  for (let leftIndex = 0; leftIndex < units.length; leftIndex += 1) {
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < units.length;
      rightIndex += 1
    ) {
      const first = units[leftIndex]!
      const second = units[rightIndex]!
      const normalizedFirst = normalize(first.text)
      const normalizedSecond = normalize(second.text)
      let kind: DuplicateMatchKind | null = null

      if (normalizedFirst === normalizedSecond) kind = "exact"
      else if (diceSimilarity(first.text, second.text) >= 0.9) kind = "near"
      else if (jaccardSimilarity(first.text, second.text) >= 0.72) {
        kind = "semantic"
      }
      if (!kind) continue

      issues.push({
        id: `${first.segmentName}:${first.line}:${second.segmentName}:${second.line}`,
        kind,
        first,
        second,
        estimatedRemovableTokens: Math.max(
          1,
          Math.ceil(Array.from(second.text).length / 4)
        ),
      })
    }
  }

  return issues
}
