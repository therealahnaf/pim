import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  DndContext,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
} from "@dnd-kit/core"
import { toast } from "sonner"
import { useShallow } from "zustand/react/shallow"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Sidebar, SidebarProvider } from "@/components/ui/sidebar"

import { findCacheFriendlyPrefix } from "../domain/cache-analysis"
import { compilePrompt, compileSegment } from "../domain/compiler"
import { detectDuplicateInstructions } from "../domain/duplicate-detection"
import { collectPromptIssues } from "../domain/issues"
import { getModel } from "../domain/models"
import { parsePrompt } from "../domain/parser"
import { compilePimSource } from "../domain/pim-compiler"
import type { PimConfig } from "../domain/pim-config"
import { getProviderPreset } from "../domain/provider-presets"
import type { PromptWorkspace, SeparatorDefinition } from "../domain/types"
import { useTokenCounts } from "../hooks/use-token-count"
import { useMountedDirectory } from "../hooks/use-mounted-directory"
import { useWorkspaceFileActions } from "../hooks/use-workspace-file-actions"
import { useWorkspaceStore } from "../state/workspace-store"
import { PreviewDialog } from "./preview-dialog"
import type { PromptEditorHandle } from "./prompt-editor"
import { RightWorkspacePanel } from "./right-workspace-panel"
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

function withoutKey<T>(record: Record<string, T>, key: string) {
  return Object.fromEntries(
    Object.entries(record).filter(([name]) => name !== key)
  ) as Record<string, T>
}

function allocateShortcutName(shortcuts: Record<string, string>) {
  let index = 1
  while (shortcuts[`custom_${index}`]) index += 1
  return `custom_${index}`
}

export function PromptWorkspacePage() {
  const editorRef = useRef<PromptEditorHandle>(null)
  const [segmentsOpen, setSegmentsOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [pimTargetOverride, setSelectedPimTarget] = useState<string | null>(
    null
  )
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  const {
    content,
    commentPrefix,
    segmentLibrary,
    shortcuts,
    variables,
    separator,
    selectedProviderId,
    selectedModelId,
    lockedSegmentNames,
    setContent,
    addSegment,
    removeSegment,
    addShortcut,
    removeShortcut,
    addVariable,
    removeVariable,
    setSelectedModel,
    setProvider,
    toggleSegmentLock,
    changeSeparator,
    insertSegment,
    moveSegment,
    replaceWorkspace,
    importPlainContent,
    applyPimConfig,
  } = useWorkspaceStore(
    useShallow((state) => ({
      content: state.content,
      commentPrefix: state.commentPrefix,
      segmentLibrary: state.segmentLibrary,
      shortcuts: state.shortcuts,
      variables: state.variables,
      separator: state.separator,
      selectedProviderId: state.selectedProviderId,
      selectedModelId: state.selectedModelId,
      lockedSegmentNames: state.lockedSegmentNames,
      setContent: state.setContent,
      addSegment: state.addSegment,
      removeSegment: state.removeSegment,
      addShortcut: state.addShortcut,
      removeShortcut: state.removeShortcut,
      addVariable: state.addVariable,
      removeVariable: state.removeVariable,
      setSelectedModel: state.setSelectedModel,
      setProvider: state.setProvider,
      toggleSegmentLock: state.toggleSegmentLock,
      changeSeparator: state.changeSeparator,
      insertSegment: state.insertSegment,
      moveSegment: state.moveSegment,
      replaceWorkspace: state.replaceWorkspace,
      importPlainContent: state.importPlainContent,
      applyPimConfig: state.applyPimConfig,
    }))
  )
  const mountedDirectory = useMountedDirectory(content, setContent)
  const activePimConfig = mountedDirectory.pimConfig
  const isPimSource = Boolean(
    activePimConfig && mountedDirectory.activeFile?.path.endsWith(".prompt.md")
  )
  const selectedPimTarget =
    pimTargetOverride && activePimConfig?.compiler.targets[pimTargetOverride]
      ? pimTargetOverride
      : (activePimConfig?.compiler.defaultTarget ?? "markdown")

  const parsed = useMemo(
    () => parsePrompt(content, separator),
    [content, separator]
  )
  const pimCompilation = useMemo(
    () =>
      isPimSource && activePimConfig
        ? compilePimSource(content, activePimConfig, selectedPimTarget)
        : null,
    [activePimConfig, content, isPimSource, selectedPimTarget]
  )
  const compileOutput = useCallback(
    (source: string) =>
      isPimSource && activePimConfig
        ? compilePimSource(source, activePimConfig, selectedPimTarget).output
        : compilePrompt(source, commentPrefix),
    [activePimConfig, commentPrefix, isPimSource, selectedPimTarget]
  )
  const compiledContent = useMemo(
    () => pimCompilation?.output ?? compileOutput(content),
    [compileOutput, content, pimCompilation?.output]
  )
  const duplicateIssues = useMemo(
    () => detectDuplicateInstructions(content, parsed, commentPrefix),
    [commentPrefix, content, parsed]
  )
  const issues = useMemo(
    () =>
      collectPromptIssues(
        content,
        parsed,
        duplicateIssues,
        pimCompilation?.diagnostics
      ),
    [content, duplicateIssues, parsed, pimCompilation?.diagnostics]
  )
  const cachePrefix = useMemo(
    () =>
      findCacheFriendlyPrefix(content, parsed, segmentLibrary, commentPrefix),
    [commentPrefix, content, parsed, segmentLibrary]
  )
  const model = useMemo(() => getModel(selectedModelId), [selectedModelId])
  const tokenInputs = useMemo(
    () =>
      Object.fromEntries([
        ["total", compiledContent],
        [
          "cache-friendly-prefix",
          compileOutput(content.slice(0, cachePrefix.endOffset)),
        ],
        ...parsed.segments.map((segment) => [
          segment.key,
          isPimSource
            ? compileOutput(
                content.slice(
                  segment.fullRange.startOffset,
                  segment.fullRange.endOffset
                )
              )
            : compileSegment(content, segment, commentPrefix),
        ]),
      ]),
    [
      cachePrefix.endOffset,
      commentPrefix,
      compileOutput,
      compiledContent,
      content,
      isPimSource,
      parsed.segments,
    ]
  )
  const {
    counts: tokenCounts,
    isCounting,
    isEstimate: tokenCountsAreEstimates,
  } = useTokenCounts(tokenInputs, model)
  const tokenCount = tokenCounts.total ?? 0
  const cacheFriendlyTokenCount = tokenCounts["cache-friendly-prefix"] ?? 0
  const workspace = useMemo<PromptWorkspace>(
    () => ({
      schemaVersion: 1,
      content,
      commentPrefix,
      segmentLibrary,
      shortcuts,
      variables,
      separator,
      selectedProviderId,
      selectedModelId,
      lockedSegmentNames,
    }),
    [
      content,
      commentPrefix,
      lockedSegmentNames,
      segmentLibrary,
      selectedModelId,
      selectedProviderId,
      separator,
      shortcuts,
      variables,
    ]
  )
  const {
    copyEscaped,
    copyFString,
    copyDocstring,
    copyRepairRequest,
    saveMarkdown,
    importFile,
  } = useWorkspaceFileActions({
    workspace,
    compiledContent,
    replaceWorkspace,
    importPlainContent,
  })
  const mountedActiveFile = mountedDirectory.activeFile
  const saveMountedFile = mountedDirectory.saveActiveFile
  const saveMountedPimConfig = mountedDirectory.savePimConfig

  useEffect(() => {
    if (
      mountedDirectory.pimConfig &&
      mountedDirectory.activeFile?.path.endsWith(".prompt.md")
    ) {
      applyPimConfig(mountedDirectory.pimConfig)
    }
  }, [
    applyPimConfig,
    mountedDirectory.activeFile?.path,
    mountedDirectory.pimConfig,
  ])

  useEffect(() => {
    const handleSaveShortcut = (event: KeyboardEvent) => {
      if (
        !mountedActiveFile ||
        event.key.toLocaleLowerCase() !== "s" ||
        (!event.ctrlKey && !event.metaKey)
      ) {
        return
      }
      event.preventDefault()
      void saveMountedFile()
    }
    window.addEventListener("keydown", handleSaveShortcut)
    return () => window.removeEventListener("keydown", handleSaveShortcut)
  }, [mountedActiveFile, saveMountedFile])

  const handleSeparatorChange = useCallback(
    (next: SeparatorDefinition) => changeSeparator(next),
    [changeSeparator]
  )

  const updatePimConfig = useCallback(
    (update: (config: PimConfig) => PimConfig) => {
      if (!isPimSource || !activePimConfig) return false
      void saveMountedPimConfig(update(activePimConfig)).then((saved) => {
        if (saved) toast.success("pim.yaml updated.")
        else toast.error("pim.yaml could not be updated.")
      })
      return true
    },
    [activePimConfig, isPimSource, saveMountedPimConfig]
  )

  const handleAddSegment = useCallback(
    (name: string, label: string, requestSpecific: boolean) => {
      if (
        updatePimConfig((config) => ({
          ...config,
          segments: {
            ...config.segments,
            [name]: { label, requestSpecific },
          },
        }))
      )
        return
      addSegment(name, label, requestSpecific)
    },
    [addSegment, updatePimConfig]
  )

  const handleRemoveSegment = useCallback(
    (id: string) => {
      const segment = segmentLibrary.find((item) => item.id === id)
      if (
        segment &&
        activePimConfig?.segments[segment.name] &&
        updatePimConfig((config) => ({
          ...config,
          segments: withoutKey(config.segments, segment.name),
        }))
      )
        return
      removeSegment(id)
    },
    [activePimConfig?.segments, removeSegment, segmentLibrary, updatePimConfig]
  )

  const handleAddShortcut = useCallback(
    (text: string) => {
      if (
        updatePimConfig((config) => ({
          ...config,
          shortcuts: {
            ...config.shortcuts,
            [allocateShortcutName(config.shortcuts)]: text,
          },
        }))
      )
        return
      addShortcut(text)
    },
    [addShortcut, updatePimConfig]
  )

  const handleRemoveShortcut = useCallback(
    (id: string) => {
      const prefix = "pim-shortcut:"
      if (
        id.startsWith(prefix) &&
        updatePimConfig((config) => ({
          ...config,
          shortcuts: withoutKey(config.shortcuts, id.slice(prefix.length)),
        }))
      )
        return
      removeShortcut(id)
    },
    [removeShortcut, updatePimConfig]
  )

  const handleAddVariable = useCallback(
    (name: string) => {
      if (
        updatePimConfig((config) => ({
          ...config,
          variables: {
            ...config.variables,
            [name]: { required: false, requestSpecific: false },
          },
        }))
      )
        return
      addVariable(name)
    },
    [addVariable, updatePimConfig]
  )

  const handleRemoveVariable = useCallback(
    (id: string) => {
      const variable = variables.find((item) => item.id === id)
      if (
        variable &&
        activePimConfig?.variables[variable.name] &&
        updatePimConfig((config) => ({
          ...config,
          variables: withoutKey(config.variables, variable.name),
        }))
      )
        return
      removeVariable(id)
    },
    [activePimConfig?.variables, removeVariable, updatePimConfig, variables]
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

  const handleLockedEdit = useCallback(() => {
    toast.info("Unlock this segment before editing it.")
  }, [])

  const handleCopyFixRequest = useCallback(
    (selectedIssues: typeof issues) =>
      copyRepairRequest(
        selectedIssues,
        getProviderPreset(selectedProviderId).label
      ),
    [copyRepairRequest, selectedProviderId]
  )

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
          workspaceName={mountedDirectory.pimConfig?.workspace.name}
          activeFilePath={mountedDirectory.activeFile?.path}
          isDirty={mountedDirectory.isDirty}
          activeMappings={mountedDirectory.activeMappings}
        />

        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <SidebarProvider className="h-full min-h-0 flex-1 bg-background">
            <Sidebar
              collapsible="none"
              className="hidden w-60 shrink-0 border-r border-sidebar-border lg:flex"
              aria-label="Prompt library sidebar"
            >
              <SegmentPanel
                segments={segmentLibrary}
                shortcuts={shortcuts}
                onAddSegment={handleAddSegment}
                onRemoveSegment={handleRemoveSegment}
                onAddShortcut={handleAddShortcut}
                onRemoveShortcut={handleRemoveShortcut}
                sourcePrefix="desktop"
              />
            </Sidebar>

            <main className="min-h-0 min-w-0 flex-1 bg-background">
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
                  segmentTokenCounts={tokenCounts}
                  tokenCountsAreEstimates={tokenCountsAreEstimates}
                  cachePrefix={cachePrefix}
                  lockedSegmentNames={lockedSegmentNames}
                  onChange={setContent}
                  onToggleSegmentLock={toggleSegmentLock}
                  onLockedEdit={handleLockedEdit}
                  variableStyle={isPimSource ? "double-curly" : "at"}
                  commentPrefix={commentPrefix}
                />
              </Suspense>
            </main>

            <Sidebar
              side="right"
              collapsible="none"
              className="hidden w-72 shrink-0 border-l border-sidebar-border lg:flex"
              aria-label="Workspace tools sidebar"
            >
              <RightWorkspacePanel
                controller={mountedDirectory}
                idPrefix="desktop"
              >
                <ToolsPanel
                  idPrefix="desktop"
                  model={model}
                  providerId={selectedProviderId}
                  tokenCount={tokenCount}
                  cacheFriendlyTokenCount={cacheFriendlyTokenCount}
                  isCounting={isCounting}
                  isTokenEstimate={tokenCountsAreEstimates}
                  variables={variables}
                  separator={separator}
                  issues={issues}
                  onModelChange={setSelectedModel}
                  onProviderChange={setProvider}
                  onAddVariable={handleAddVariable}
                  onRemoveVariable={handleRemoveVariable}
                  onSeparatorChange={handleSeparatorChange}
                  onCopyFixRequest={handleCopyFixRequest}
                  isPimSource={isPimSource}
                  compilerTargets={Object.entries(
                    activePimConfig?.compiler.targets ?? {}
                  ).map(([id, target]) => ({ id, format: target.format }))}
                  selectedCompilerTarget={selectedPimTarget}
                  onCompilerTargetChange={setSelectedPimTarget}
                />
              </RightWorkspacePanel>
            </Sidebar>

            <Sheet open={segmentsOpen} onOpenChange={setSegmentsOpen}>
              <SheetContent side="left" className="w-72 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Segments</SheetTitle>
                  <SheetDescription>Prompt segment library</SheetDescription>
                </SheetHeader>
                <SegmentPanel
                  segments={segmentLibrary}
                  shortcuts={shortcuts}
                  onAddSegment={handleAddSegment}
                  onRemoveSegment={handleRemoveSegment}
                  onAddShortcut={handleAddShortcut}
                  onRemoveShortcut={handleRemoveShortcut}
                  sourcePrefix="mobile"
                />
              </SheetContent>
            </Sheet>

            <Sheet open={toolsOpen} onOpenChange={setToolsOpen}>
              <SheetContent side="right" className="w-80 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Files and tools</SheetTitle>
                  <SheetDescription>
                    Directory explorer, model, variables, and separator controls
                  </SheetDescription>
                </SheetHeader>
                <RightWorkspacePanel
                  controller={mountedDirectory}
                  idPrefix="mobile"
                >
                  <ToolsPanel
                    idPrefix="mobile"
                    model={model}
                    providerId={selectedProviderId}
                    tokenCount={tokenCount}
                    cacheFriendlyTokenCount={cacheFriendlyTokenCount}
                    isCounting={isCounting}
                    isTokenEstimate={tokenCountsAreEstimates}
                    variables={variables}
                    separator={separator}
                    issues={issues}
                    onModelChange={setSelectedModel}
                    onProviderChange={setProvider}
                    onAddVariable={handleAddVariable}
                    onRemoveVariable={handleRemoveVariable}
                    onSeparatorChange={handleSeparatorChange}
                    onCopyFixRequest={handleCopyFixRequest}
                    isPimSource={isPimSource}
                    compilerTargets={Object.entries(
                      activePimConfig?.compiler.targets ?? {}
                    ).map(([id, target]) => ({ id, format: target.format }))}
                    selectedCompilerTarget={selectedPimTarget}
                    onCompilerTargetChange={setSelectedPimTarget}
                  />
                </RightWorkspacePanel>
              </SheetContent>
            </Sheet>
          </SidebarProvider>
        </DndContext>

        <PreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          content={compiledContent}
          modelLabel={model.label}
          tokenCount={tokenCount}
          isTokenEstimate={tokenCountsAreEstimates}
          issueCount={issues.length}
          outputLabel={isPimSource ? selectedPimTarget : undefined}
        />
      </div>
    </div>
  )
}
