import { lazy, Suspense, useCallback, useMemo, useRef, useState } from "react"
import {
  DndContext,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
} from "@dnd-kit/core"
import { useShallow } from "zustand/react/shallow"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

import { getModel } from "../domain/models"
import { parsePrompt } from "../domain/parser"
import type { PromptWorkspace, SeparatorDefinition } from "../domain/types"
import { useTokenCount } from "../hooks/use-token-count"
import { useWorkspaceFileActions } from "../hooks/use-workspace-file-actions"
import { useWorkspaceStore } from "../state/workspace-store"
import { PreviewDialog } from "./preview-dialog"
import type { PromptEditorHandle } from "./prompt-editor"
import { SegmentPanel } from "./segment-panel"
import { ToolsPanel } from "./tools-panel"
import { WorkspaceHeader } from "./workspace-header"

const PromptEditor = lazy(async () => {
  const module = await import("./prompt-editor")
  return { default: module.PromptEditor }
})

interface DragPayload {
  kind: "palette" | "segment"
  name?: string
  segmentKey?: string
}

function dragCenterY(event: DragMoveEvent | DragEndEvent) {
  const rect = event.active.rect.current.translated
  return rect ? rect.top + rect.height / 2 : null
}

export function PromptWorkspacePage() {
  const editorRef = useRef<PromptEditorHandle>(null)
  const [segmentsOpen, setSegmentsOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  const {
    content,
    segmentLibrary,
    shortcuts,
    variables,
    separator,
    selectedModelId,
    setContent,
    addSegment,
    addShortcut,
    addVariable,
    setSelectedModel,
    changeSeparator,
    insertSegment,
    moveSegment,
    replaceWorkspace,
    importPlainContent,
  } = useWorkspaceStore(
    useShallow((state) => ({
      content: state.content,
      segmentLibrary: state.segmentLibrary,
      shortcuts: state.shortcuts,
      variables: state.variables,
      separator: state.separator,
      selectedModelId: state.selectedModelId,
      setContent: state.setContent,
      addSegment: state.addSegment,
      addShortcut: state.addShortcut,
      addVariable: state.addVariable,
      setSelectedModel: state.setSelectedModel,
      changeSeparator: state.changeSeparator,
      insertSegment: state.insertSegment,
      moveSegment: state.moveSegment,
      replaceWorkspace: state.replaceWorkspace,
      importPlainContent: state.importPlainContent,
    }))
  )

  const parsed = useMemo(
    () => parsePrompt(content, separator),
    [content, separator]
  )
  const model = useMemo(() => getModel(selectedModelId), [selectedModelId])
  const { count: tokenCount, isCounting } = useTokenCount(content, model)
  const workspace = useMemo<PromptWorkspace>(
    () => ({
      schemaVersion: 1,
      content,
      segmentLibrary,
      shortcuts,
      variables,
      separator,
      selectedModelId,
    }),
    [content, segmentLibrary, selectedModelId, separator, shortcuts, variables]
  )
  const { copyEscaped, copyFString, copyDocstring, saveMarkdown, importFile } =
    useWorkspaceFileActions({ workspace, replaceWorkspace, importPlainContent })

  const handleSeparatorChange = useCallback(
    (next: SeparatorDefinition) => changeSeparator(next),
    [changeSeparator]
  )

  const handleDragMove = useCallback((event: DragMoveEvent) => {
    if (event.over?.id !== "prompt-editor-drop") {
      editorRef.current?.clearDropLine()
      return
    }
    const clientY = dragCenterY(event)
    if (clientY !== null) editorRef.current?.setDropClientY(clientY)
  }, [])

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      if (event.over?.id !== "prompt-editor-drop") {
        editorRef.current?.clearDropLine()
        return
      }

      const clientY = dragCenterY(event)
      const lineNumber =
        clientY === null
          ? (editorRef.current?.getLastLine() ?? 1)
          : (editorRef.current?.setDropClientY(clientY) ?? 1)
      const data = event.active.data.current as DragPayload | undefined
      let caretOffset: number | null = null

      if (data?.kind === "palette" && data.name) {
        caretOffset = insertSegment(data.name, lineNumber)?.caretOffset ?? null
      }
      if (data?.kind === "segment" && data.segmentKey) {
        caretOffset =
          moveSegment(data.segmentKey, lineNumber)?.caretOffset ?? null
      }

      editorRef.current?.clearDropLine()
      if (caretOffset !== null) editorRef.current?.revealOffset(caretOffset)
    },
    [insertSegment, moveSegment]
  )

  const handleDragCancel = useCallback(() => {
    editorRef.current?.clearDropLine()
  }, [])

  return (
    <div className="h-svh overflow-hidden bg-muted/40 p-2 sm:p-3">
      <div className="mx-auto flex h-full max-w-[100rem] flex-col overflow-hidden rounded-2xl border bg-background shadow-sm">
        <WorkspaceHeader
          onOpenSegments={() => setSegmentsOpen(true)}
          onOpenTools={() => setToolsOpen(true)}
          onCopyEscaped={copyEscaped}
          onPreview={() => setPreviewOpen(true)}
          onSaveMarkdown={saveMarkdown}
          onCopyFString={copyFString}
          onCopyDocstring={copyDocstring}
          onImport={importFile}
        />

        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[15rem_minmax(0,1fr)_17rem]">
            <aside className="hidden min-h-0 border-r lg:block">
              <SegmentPanel
                segments={segmentLibrary}
                shortcuts={shortcuts}
                onAddSegment={addSegment}
                onAddShortcut={addShortcut}
                sourcePrefix="desktop"
              />
            </aside>

            <main className="min-h-0 min-w-0 bg-background">
              <Suspense
                fallback={
                  <div
                    className="flex h-full items-center justify-center text-xs text-muted-foreground"
                    role="status"
                  >
                    Loading editor…
                  </div>
                }
              >
                <PromptEditor
                  ref={editorRef}
                  content={content}
                  parsed={parsed}
                  separator={separator}
                  variables={variables}
                  segments={segmentLibrary}
                  shortcuts={shortcuts}
                  onChange={setContent}
                />
              </Suspense>
            </main>

            <aside className="hidden min-h-0 border-l lg:block">
              <ToolsPanel
                idPrefix="desktop"
                model={model}
                tokenCount={tokenCount}
                isCounting={isCounting}
                variables={variables}
                separator={separator}
                onModelChange={setSelectedModel}
                onAddVariable={addVariable}
                onSeparatorChange={handleSeparatorChange}
              />
            </aside>
          </div>

          <Sheet open={segmentsOpen} onOpenChange={setSegmentsOpen}>
            <SheetContent side="left" className="w-72 p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Segments</SheetTitle>
                <SheetDescription>Prompt segment library</SheetDescription>
              </SheetHeader>
              <SegmentPanel
                segments={segmentLibrary}
                shortcuts={shortcuts}
                onAddSegment={addSegment}
                onAddShortcut={addShortcut}
                sourcePrefix="mobile"
              />
            </SheetContent>
          </Sheet>

          <Sheet open={toolsOpen} onOpenChange={setToolsOpen}>
            <SheetContent side="right" className="w-80 p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Tools</SheetTitle>
                <SheetDescription>
                  Model, variables, and separator controls
                </SheetDescription>
              </SheetHeader>
              <ToolsPanel
                idPrefix="mobile"
                model={model}
                tokenCount={tokenCount}
                isCounting={isCounting}
                variables={variables}
                separator={separator}
                onModelChange={setSelectedModel}
                onAddVariable={addVariable}
                onSeparatorChange={handleSeparatorChange}
              />
            </SheetContent>
          </Sheet>
        </DndContext>

        <PreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          content={content}
          modelLabel={model.label}
          tokenCount={tokenCount}
          diagnosticCount={parsed.diagnostics.length}
        />
      </div>
    </div>
  )
}
