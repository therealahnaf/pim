import { memo } from "react"
import { useDraggable } from "@dnd-kit/core"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, Lock, LockOpen } from "lucide-react"

import { Badge } from "@pim/editor/components/ui/badge"
import { Button } from "@pim/editor/components/ui/button"

interface SegmentMoveHandleProps {
  segmentKey: string
  name: string
  top: number
  tokenCount: number
  isEstimate: boolean
  isLocked: boolean
  onToggleLock: (name: string) => void
}

export const SegmentMoveHandle = memo(function SegmentMoveHandle({
  segmentKey,
  name,
  top,
  tokenCount,
  isEstimate,
  isLocked,
  onToggleLock,
}: SegmentMoveHandleProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `editor-segment:${segmentKey}`,
      data: { kind: "segment", segmentKey, label: name },
      disabled: isLocked,
    })

  return (
    <>
      <div
        ref={setNodeRef}
        className="absolute left-0 z-20 flex h-5 items-center"
        style={{
          top,
          transform: CSS.Translate.toString(transform),
          visibility: top < 0 ? "hidden" : "visible",
          opacity: isDragging ? 0.4 : undefined,
        }}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          disabled={isLocked}
          aria-label={`Move ${name} segment`}
          title={isLocked ? `${name} is locked` : `Move ${name}`}
          className="size-5 touch-none rounded-none opacity-70 hover:opacity-100 disabled:opacity-35"
          {...listeners}
          {...attributes}
        >
          <GripVertical className="size-3" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="size-5 rounded-none bg-background/90"
          aria-label={`${isLocked ? "Unlock" : "Lock"} ${name} segment`}
          title={`${isLocked ? "Unlock" : "Lock"} ${name}`}
          onClick={() => onToggleLock(name)}
        >
          {isLocked ? <Lock /> : <LockOpen />}
        </Button>
      </div>

      <div
        className="absolute right-3 z-20 flex h-5 items-center"
        style={{ top, visibility: top < 0 ? "hidden" : "visible" }}
      >
        <Badge
          variant="secondary"
          className="h-5 rounded-sm px-1.5 text-[9px] font-normal tabular-nums"
          title={isEstimate ? "Estimated token count" : "Model tokenizer count"}
        >
          {tokenCount} tokens{isEstimate ? " est." : ""}
        </Badge>
      </div>
    </>
  )
})
