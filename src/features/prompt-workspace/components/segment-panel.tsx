import { memo, useCallback, useRef, useState } from "react"
import { useDraggable } from "@dnd-kit/core"
import { CSS } from "@dnd-kit/utilities"
import { Check, Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { PromptShortcut, SegmentDefinition } from "../domain/types"
import { isValidSegmentName, toSegmentName } from "../domain/validation"
import { ShortcutSection } from "./shortcut-section"

interface DraggableSegmentProps {
  segment: SegmentDefinition
  sourcePrefix: string
  onRemove: (id: string) => void
}

const DraggableSegment = memo(function DraggableSegment({
  segment,
  sourcePrefix,
  onRemove,
}: DraggableSegmentProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `${sourcePrefix}:palette:${segment.id}`,
      data: { kind: "palette", name: segment.name, label: segment.label },
    })

  const removable = segment.origin !== "built-in"

  return (
    <div
      ref={setNodeRef}
      className="flex min-w-0 border bg-background"
      style={{
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.45 : 1,
      }}
    >
      <Button
        type="button"
        variant="ghost"
        size="xs"
        className="min-w-0 flex-1 touch-none justify-start overflow-hidden rounded-none px-2"
        title={`Drag ${segment.label} into the prompt`}
        {...listeners}
        {...attributes}
      >
        <span className="truncate">{segment.label}</span>
        {segment.requestSpecific && (
          <span
            className="ml-auto size-1.5 shrink-0 rounded-full bg-amber-500"
            title="Request-specific"
            aria-label="Request-specific"
          />
        )}
      </Button>
      {removable && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="size-7 shrink-0 rounded-none border-l text-muted-foreground hover:text-foreground"
          aria-label={`Remove ${segment.label} segment`}
          title={`Remove ${segment.label}`}
          onClick={() => onRemove(segment.id)}
        >
          <X className="size-3" />
        </Button>
      )}
    </div>
  )
})

interface SegmentPanelProps {
  segments: SegmentDefinition[]
  shortcuts: PromptShortcut[]
  onAddSegment: (name: string, label: string, requestSpecific: boolean) => void
  onRemoveSegment: (id: string) => void
  onAddShortcut: (text: string) => void
  onRemoveShortcut: (id: string) => void
  sourcePrefix: string
}

export const SegmentPanel = memo(function SegmentPanel({
  segments,
  shortcuts,
  onAddSegment,
  onRemoveSegment,
  onAddShortcut,
  onRemoveShortcut,
  sourcePrefix,
}: SegmentPanelProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [label, setLabel] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [requestSpecific, setRequestSpecific] = useState(false)
  const committingRef = useRef(false)

  const cancel = useCallback(() => {
    setIsAdding(false)
    setLabel("")
    setError(null)
    setRequestSpecific(false)
  }, [])

  const commit = useCallback(() => {
    if (committingRef.current) return
    const name = toSegmentName(label)
    if (!label.trim() || !isValidSegmentName(name)) {
      setError("Enter a name that starts with a letter.")
      return
    }
    if (segments.some((segment) => segment.name === name)) {
      setError("That segment already exists.")
      return
    }

    committingRef.current = true
    onAddSegment(name, label.trim(), requestSpecific)
    cancel()
    window.setTimeout(() => {
      committingRef.current = false
    }, 0)
  }, [cancel, label, onAddSegment, requestSpecific, segments])

  return (
    <section
      className="flex h-full min-h-0 flex-col bg-card"
      aria-labelledby={`${sourcePrefix}-segments-title`}
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b px-4">
        <div>
          <h2
            id={`${sourcePrefix}-segments-title`}
            className="text-sm font-medium"
          >
            Segments
          </h2>
          <p className="text-[11px] text-muted-foreground">
            Drag blocks into the editor
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Add segment"
          onClick={() => setIsAdding(true)}
        >
          <Plus />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-2 gap-2">
          {segments.map((segment) => (
            <DraggableSegment
              key={segment.id}
              segment={segment}
              sourcePrefix={sourcePrefix}
              onRemove={onRemoveSegment}
            />
          ))}

          {isAdding && (
            <div className="col-span-2 border bg-background p-2">
              <div className="flex gap-1">
                <Input
                  autoFocus
                  value={label}
                  aria-label="Segment name"
                  aria-invalid={Boolean(error)}
                  placeholder="Segment name"
                  className="h-7 min-w-0 flex-1"
                  onChange={(event) => {
                    setLabel(event.target.value)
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
                  aria-label="Save segment"
                  onClick={commit}
                >
                  <Check />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Cancel segment"
                  onClick={cancel}
                >
                  <X />
                </Button>
              </div>
              {label.trim() && !error && (
                <p className="mt-1 truncate text-[10px] text-muted-foreground">
                  {toSegmentName(label)}
                </p>
              )}
              <label className="mt-1.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <input
                  type="checkbox"
                  className="size-3 accent-primary"
                  checked={requestSpecific}
                  onChange={(event) => setRequestSpecific(event.target.checked)}
                />
                Request-specific segment
              </label>
              {error && (
                <p className="mt-1 text-[10px] text-destructive">{error}</p>
              )}
            </div>
          )}
        </div>

        <ShortcutSection
          idPrefix={sourcePrefix}
          shortcuts={shortcuts}
          onAddShortcut={onAddShortcut}
          onRemoveShortcut={onRemoveShortcut}
        />
      </div>
    </section>
  )
})
