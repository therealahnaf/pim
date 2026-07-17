import type { RefObject } from "react"
import { Keyboard } from "lucide-react"

import { Button } from "@pim/editor/components/ui/button"
import { cn } from "@pim/editor/lib/utils"

import type { VimModeStatus } from "../hooks/use-vim-mode"

interface VimModeBarProps {
  isEnabled: boolean
  status: VimModeStatus
  statusRef: RefObject<HTMLDivElement | null>
  onToggle: () => void
}

const fallbackLabel: Record<VimModeStatus, string> = {
  disabled: "Standard keybindings",
  loading: "Starting Vim…",
  ready: "",
  error: "Vim failed to start",
}

export function VimModeBar({
  isEnabled,
  status,
  statusRef,
  onToggle,
}: VimModeBarProps) {
  return (
    <footer
      className="flex h-7 shrink-0 items-center gap-3 border-t bg-muted/45 px-2 font-mono text-[10px] text-muted-foreground"
      aria-label="Editor keybindings"
    >
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full bg-muted-foreground/40",
          status === "ready" && "bg-primary shadow-[0_0_0_3px_var(--accent)]",
          status === "error" && "bg-destructive"
        )}
        aria-hidden="true"
      />

      <div className="relative h-full min-w-0 flex-1">
        <div
          ref={statusRef}
          className="vim-status-display truncate"
          data-testid="vim-status"
          aria-live="polite"
        />
        {status !== "ready" && (
          <span
            className={cn(
              "absolute inset-0 flex items-center",
              status === "error" && "text-destructive"
            )}
            role={status === "error" ? "alert" : undefined}
          >
            {fallbackLabel[status]}
          </span>
        )}
      </div>

      <Button
        type="button"
        variant={isEnabled ? "secondary" : "ghost"}
        size="xs"
        className="h-5 border border-transparent px-1.5 font-mono text-[10px] tracking-wider uppercase aria-checked:border-primary/25 aria-checked:text-foreground"
        role="switch"
        aria-checked={isEnabled}
        aria-label={isEnabled ? "Disable Vim mode" : "Enable Vim mode"}
        onClick={onToggle}
      >
        <Keyboard className="size-3" />
        Vim
      </Button>
    </footer>
  )
}
