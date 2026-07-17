import { memo, useEffect, useState } from "react"
import { ClipboardCheck } from "lucide-react"

import { Badge } from "@pim/editor/components/ui/badge"
import { Button } from "@pim/editor/components/ui/button"

import type { PromptIssue } from "@pim/core"

interface IssuesPanelProps {
  issues: PromptIssue[]
  onCopyFixRequest: (issues: PromptIssue[]) => void
}

export const IssuesPanel = memo(function IssuesPanel({
  issues,
  onCopyFixRequest,
}: IssuesPanelProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(issues.map((issue) => issue.id))
  )

  useEffect(() => {
    setSelectedIds(new Set(issues.map((issue) => issue.id)))
  }, [issues])

  const selected = issues.filter((issue) => selectedIds.has(issue.id))

  return (
    <div className="space-y-2" aria-label="Prompt issues">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium">Issues</span>
        <Badge variant={issues.length ? "secondary" : "outline"}>
          {issues.length}
        </Badge>
      </div>

      {issues.length === 0 ? (
        <p className="text-[10px] text-muted-foreground">No issues detected.</p>
      ) : (
        <div className="space-y-1.5">
          {issues.map((issue) => (
            <label
              key={issue.id}
              className="flex cursor-pointer gap-2 border bg-background p-2 text-[10px]"
            >
              <input
                type="checkbox"
                className="mt-0.5 size-3 accent-primary"
                checked={selectedIds.has(issue.id)}
                onChange={(event) => {
                  setSelectedIds((current) => {
                    const next = new Set(current)
                    if (event.target.checked) next.add(issue.id)
                    else next.delete(issue.id)
                    return next
                  })
                }}
              />
              <span className="min-w-0 space-y-1">
                <span className="flex flex-wrap items-center gap-1">
                  <Badge
                    variant={
                      issue.severity === "error" ? "destructive" : "outline"
                    }
                    className="rounded-sm px-1 py-0 text-[8px] uppercase"
                  >
                    {issue.label}
                  </Badge>
                  {issue.estimatedRemovableTokens !== undefined && (
                    <span className="text-muted-foreground">
                      ~{issue.estimatedRemovableTokens} removable tokens
                    </span>
                  )}
                </span>
                <span className="block text-muted-foreground">
                  {issue.message}
                </span>
                {issue.locations.map((location) => (
                  <span
                    key={`${location.segmentName}:${location.line}:${location.text}`}
                    className="block truncate"
                  >
                    {location.segmentName}, line {location.line}:{" "}
                    {location.text}
                  </span>
                ))}
              </span>
            </label>
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full justify-center"
        disabled={selected.length === 0}
        onClick={() => onCopyFixRequest(selected)}
      >
        <ClipboardCheck />
        Copy with fix request
      </Button>
    </div>
  )
})
