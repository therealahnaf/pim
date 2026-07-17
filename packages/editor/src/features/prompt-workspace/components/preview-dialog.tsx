import { memo } from "react"

import { Badge } from "@pim/editor/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@pim/editor/components/ui/dialog"

interface PreviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  content: string
  modelLabel: string
  tokenCount: number
  isTokenEstimate: boolean
  issueCount: number
  outputLabel?: string
}

export const PreviewDialog = memo(function PreviewDialog({
  open,
  onOpenChange,
  content,
  modelLabel,
  tokenCount,
  isTokenEstimate,
  issueCount,
  outputLabel,
}: PreviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(80vh,48rem)] flex-col sm:max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle>Prompt preview</DialogTitle>
            <Badge variant={issueCount ? "destructive" : "secondary"}>
              {issueCount} {issueCount === 1 ? "issue" : "issues"}
            </Badge>
          </div>
          <DialogDescription>
            {outputLabel ? `${outputLabel} · ` : ""}
            {modelLabel} · {new Intl.NumberFormat("en-US").format(tokenCount)}{" "}
            tokens{isTokenEstimate ? " (estimate)" : ""}
          </DialogDescription>
        </DialogHeader>
        <pre className="min-h-0 flex-1 overflow-auto border bg-muted/40 p-4 font-mono text-xs leading-6 whitespace-pre-wrap">
          {content}
        </pre>
      </DialogContent>
    </Dialog>
  )
})
