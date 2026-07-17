import { memo } from "react"
import { Copy, FileCode2, PanelLeft, SlidersHorizontal } from "lucide-react"

import { Button } from "@pim/editor/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@pim/editor/components/ui/tooltip"

import { ActionMenubar } from "./action-menubar"
import { ThemeToggle } from "./theme-toggle"
import type { ResolvedPimMapping } from "@pim/core"

const siteUrl =
  import.meta.env.VITE_SITE_URL?.trim() ||
  import.meta.env.VITE_LANDING_URL?.trim() ||
  (import.meta.env.DEV ? "http://localhost:5174" : "/")

interface WorkspaceHeaderProps {
  onOpenSegments: () => void
  onOpenTools: () => void
  onCopySource: () => void
  onPreview: () => void
  onSaveMarkdown: () => void
  onCopyFString: () => void
  onCopyDocstring: () => void
  onImport: (file: File) => void
  workspaceName?: string
  activeFilePath?: string
  isDirty?: boolean
  activeMappings?: ResolvedPimMapping[]
}

export const WorkspaceHeader = memo(function WorkspaceHeader({
  onOpenSegments,
  onOpenTools,
  onCopySource,
  onPreview,
  onSaveMarkdown,
  onCopyFString,
  onCopyDocstring,
  onImport,
  workspaceName,
  activeFilePath,
  isDirty = false,
  activeMappings = [],
}: WorkspaceHeaderProps) {
  const activeFileName = activeFilePath?.split("/").at(-1)
  return (
    <header className="grid h-12 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center border-b bg-background lg:grid-cols-[18rem_minmax(0,1fr)_18rem]">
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
        <a
          href={siteUrl}
          className="hidden min-w-0 items-baseline gap-2 outline-none hover:text-primary focus-visible:ring-1 focus-visible:ring-ring lg:flex"
          aria-label="Go to PIM home"
        >
          <span className="text-base font-semibold tracking-[-0.08em]">
            pim
          </span>
          <span className="truncate font-mono text-[9px] tracking-wide text-muted-foreground uppercase">
            {workspaceName ?? "open workspace"}
          </span>
        </a>
      </div>

      <div className="flex min-w-0 items-center justify-between border-x px-3 lg:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <FileCode2 className="size-3.5 shrink-0 text-muted-foreground" />
          <h1 className="truncate font-mono text-xs font-medium">
            {activeFileName ?? "scratch.prompt.md"}
          </h1>
          {isDirty && (
            <span
              className="size-1.5 shrink-0 rounded-full bg-primary"
              aria-label="Unsaved changes"
            />
          )}
          {activeMappings.slice(0, 1).map((mapping) => (
            <span
              key={`${mapping.kind}:${mapping.name}`}
              className="hidden shrink-0 border border-border bg-muted px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground xl:inline"
            >
              {mapping.kind === "agents" ? "agent" : "prompt"}:{mapping.name}
            </span>
          ))}
          {activeMappings.length > 1 && (
            <span className="hidden text-[9px] text-muted-foreground xl:inline">
              +{activeMappings.length - 1}
            </span>
          )}
        </div>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Copy editor content"
                onClick={onCopySource}
              />
            }
          >
            <Copy />
          </TooltipTrigger>
          <TooltipContent>Copy editor content</TooltipContent>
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
