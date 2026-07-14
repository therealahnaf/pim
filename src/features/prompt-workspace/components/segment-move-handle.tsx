import { memo } from "react"
import { useDraggable } from "@dnd-kit/core"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"

import { Button } from "@/components/ui/button"

interface SegmentMoveHandleProps {
  segmentKey: string
  name: string
  top: number
}

export const SegmentMoveHandle = memo(function SegmentMoveHandle({
  segmentKey,
  name,
  top,
}: SegmentMoveHandleProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `editor-segment:${segmentKey}`,
      data: { kind: "segment", segmentKey, label: name },
    })

  return (
    <Button
      ref={setNodeRef}
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={`Move ${name} segment`}
      title={`Move ${name}`}
      className="absolute left-0 z-20 size-5 touch-none rounded-none opacity-70 hover:opacity-100"
      style={{
        top,
        transform: CSS.Translate.toString(transform),
        visibility: top < 0 ? "hidden" : "visible",
        opacity: isDragging ? 0.4 : undefined,
      }}
      {...listeners}
      {...attributes}
    >
      <GripVertical className="size-3" />
    </Button>
  )
})
