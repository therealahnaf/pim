import { memo } from "react"
import { Copy, PanelLeft, SlidersHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import { ActionMenubar } from "./action-menubar"
import { ThemeToggle } from "./theme-toggle"

interface WorkspaceHeaderProps {
  onOpenSegments: () => void
  onOpenTools: () => void
  onCopyEscaped: () => void
  onPreview: () => void
  onSaveMarkdown: () => void
  onCopyFString: () => void
  onCopyDocstring: () => void
  onImport: (file: File) => void
}

export const WorkspaceHeader = memo(function WorkspaceHeader({
  onOpenSegments,
  onOpenTools,
  onCopyEscaped,
  onPreview,
  onSaveMarkdown,
  onCopyFString,
  onCopyDocstring,
  onImport,
}: WorkspaceHeaderProps) {
  return (
    <header className="grid h-12 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center border-b bg-background lg:grid-cols-[15rem_minmax(0,1fr)_17rem]">
      <div className="flex items-center gap-2 px-2 lg:px-4">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          aria-label="Open segments"
          onClick={onOpenSegments}
        >
          <PanelLeft />
        </Button>
        <span className="hidden text-xs font-medium tracking-wide text-muted-foreground lg:inline">
          PROMPT WORKSPACE
        </span>
      </div>

      <div className="flex min-w-0 items-center justify-between border-x px-3 lg:px-4">
        <div className="min-w-0">
          <h1 className="truncate text-sm font-medium">Prompt Editor</h1>
          <p className="hidden text-[10px] text-muted-foreground sm:block">
            Structured prompt composition
          </p>
        </div>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Copy escaped prompt"
                onClick={onCopyEscaped}
              />
            }
          >
            <Copy />
          </TooltipTrigger>
          <TooltipContent>Copy escaped string</TooltipContent>
        </Tooltip>
      </div>

      <div className="flex items-center justify-end gap-1 px-2 lg:px-3">
        <div className="hidden sm:block">
          <ActionMenubar
            onPreview={onPreview}
            onSaveMarkdown={onSaveMarkdown}
            onCopyFString={onCopyFString}
            onCopyDocstring={onCopyDocstring}
            onImport={onImport}
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          aria-label="Open tools"
          onClick={onOpenTools}
        >
          <SlidersHorizontal />
        </Button>
        <ThemeToggle />
      </div>

      <div className="absolute right-20 sm:hidden">
        <ActionMenubar
          onPreview={onPreview}
          onSaveMarkdown={onSaveMarkdown}
          onCopyFString={onCopyFString}
          onCopyDocstring={onCopyDocstring}
          onImport={onImport}
        />
      </div>
    </header>
  )
})
