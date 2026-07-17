import type { DuplicateIssue } from "./duplicate-detection"
import type { PimCompileDiagnostic } from "./pim-compiler"
import type { ParseResult, PromptDiagnostic } from "./types"

export type PromptIssueCategory = "syntax" | "duplicate" | "workspace"

export interface PromptIssueLocation {
  segmentName: string
  line: number
  text: string
}

export interface PromptIssue {
  id: string
  category: PromptIssueCategory
  severity: "error" | "warning"
  kind: string
  label: string
  message: string
  locations: PromptIssueLocation[]
  estimatedRemovableTokens?: number
}

function labelFromCode(code: string) {
  return code
    .replaceAll("-", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function lineText(content: string, line: number) {
  return content.split(/\r?\n/)[line - 1]?.trim() ?? ""
}

function segmentAtLine(parsed: ParseResult, line: number) {
  return parsed.segments.find(
    (segment) =>
      line >= segment.fullRange.startLine && line <= segment.fullRange.endLine
  )?.name
}

function diagnosticIssue(
  content: string,
  parsed: ParseResult,
  diagnostic: PromptDiagnostic
): PromptIssue {
  const line = diagnostic.range.startLine
  return {
    id: `syntax:${diagnostic.code}:${diagnostic.range.startOffset}`,
    category: "syntax",
    severity: diagnostic.severity,
    kind: diagnostic.code,
    label: labelFromCode(diagnostic.code),
    message: diagnostic.message,
    locations: [
      {
        segmentName: segmentAtLine(parsed, line) ?? "prompt",
        line,
        text: lineText(content, line),
      },
    ],
  }
}

function duplicateIssue(issue: DuplicateIssue): PromptIssue {
  return {
    id: `duplicate:${issue.id}`,
    category: "duplicate",
    severity: "warning",
    kind: `duplicate-${issue.kind}`,
    label: `${labelFromCode(issue.kind)} duplicate`,
    message: "These instructions express the same requirement.",
    locations: [issue.first, issue.second],
    estimatedRemovableTokens: issue.estimatedRemovableTokens,
  }
}

function pimCompileIssue(
  content: string,
  parsed: ParseResult,
  diagnostic: PimCompileDiagnostic,
  index: number
): PromptIssue {
  const line = diagnostic.line
  return {
    id: `workspace:${diagnostic.code}:${diagnostic.variableName ?? index}`,
    category: "workspace",
    severity: diagnostic.severity,
    kind: diagnostic.code,
    label: labelFromCode(diagnostic.code),
    message: diagnostic.message,
    locations: line
      ? [
          {
            segmentName: segmentAtLine(parsed, line) ?? "prompt",
            line,
            text: lineText(content, line),
          },
        ]
      : [],
  }
}

export function collectPromptIssues(
  content: string,
  parsed: ParseResult,
  duplicateIssues: DuplicateIssue[],
  pimDiagnostics: PimCompileDiagnostic[] = []
): PromptIssue[] {
  return [
    ...parsed.diagnostics.map((diagnostic) =>
      diagnosticIssue(content, parsed, diagnostic)
    ),
    ...duplicateIssues.map(duplicateIssue),
    ...pimDiagnostics.map((diagnostic, index) =>
      pimCompileIssue(content, parsed, diagnostic, index)
    ),
  ]
}
