import { memo, useCallback, useRef, useState } from "react"
import { Check, Plus, X } from "lucide-react"

import { Button } from "@pim/editor/components/ui/button"
import { Input } from "@pim/editor/components/ui/input"

import type { PromptShortcut } from "@pim/core"

interface ShortcutSectionProps {
  idPrefix: string
  shortcuts: PromptShortcut[]
  onAddShortcut: (text: string) => void
  onRemoveShortcut: (id: string) => void
}

export const ShortcutSection = memo(function ShortcutSection({
  idPrefix,
  shortcuts,
  onAddShortcut,
  onRemoveShortcut,
}: ShortcutSectionProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const committingRef = useRef(false)

  const cancel = useCallback(() => {
    setIsAdding(false)
    setText("")
    setError(null)
  }, [])

  const commit = useCallback(() => {
    if (committingRef.current) return
    const normalized = text.trim()
    if (!normalized) {
      setError("Shortcut text is required.")
      return
    }
    if (
      shortcuts.some(
        (shortcut) =>
          shortcut.text.toLocaleLowerCase() === normalized.toLocaleLowerCase()
      )
    ) {
      setError("That shortcut already exists.")
      return
    }

    committingRef.current = true
    onAddShortcut(normalized)
    cancel()
    window.setTimeout(() => {
      committingRef.current = false
    }, 0)
  }, [cancel, onAddShortcut, shortcuts, text])

  return (
    <section
      className="mt-3 border-t border-sidebar-border pt-3"
      aria-labelledby={`${idPrefix}-shortcuts-title`}
    >
      <div className="mb-2 flex items-center justify-between">
        <div>
          <h3
            id={`${idPrefix}-shortcuts-title`}
            className="text-xs font-medium"
          >
            Shortcuts
          </h3>
          <p className="text-[10px] text-sidebar-foreground/60">
            Type \ in the editor
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Add shortcut"
          onClick={() => setIsAdding(true)}
        >
          <Plus />
        </Button>
      </div>

      <ul className="space-y-0.5">
        {shortcuts.map((shortcut) => (
          <li
            key={shortcut.id}
            className="group/shortcut flex items-start border border-transparent text-[11px] leading-4 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            title={shortcut.text}
          >
            <span className="min-w-0 flex-1 px-2 py-1.5">{shortcut.text}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="size-7 shrink-0 text-sidebar-foreground/45 opacity-0 group-focus-within/shortcut:opacity-100 group-hover/shortcut:opacity-100 hover:text-sidebar-foreground"
              aria-label={`Remove ${shortcut.text} shortcut`}
              title="Remove shortcut"
              onClick={() => onRemoveShortcut(shortcut.id)}
            >
              <X className="size-3" />
            </Button>
          </li>
        ))}
      </ul>

      {isAdding && (
        <div className="mt-2 border bg-background p-2">
          <div className="flex gap-1">
            <Input
              autoFocus
              value={text}
              aria-label="Shortcut text"
              aria-invalid={Boolean(error)}
              placeholder="Shortcut text"
              className="h-7 min-w-0 flex-1"
              onChange={(event) => {
                setText(event.target.value)
                setError(null)
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") commit()
                if (event.key === "Escape") cancel()
              }}
            />
            <Button
              type="button"
              size="icon-sm"
              aria-label="Save shortcut"
              onClick={commit}
            >
              <Check />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Cancel shortcut"
              onClick={cancel}
            >
              <X />
            </Button>
          </div>
          {error && (
            <p className="mt-1 text-[10px] text-destructive">{error}</p>
          )}
        </div>
      )}
    </section>
  )
})
