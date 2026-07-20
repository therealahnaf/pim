import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useReducer,
  useRef,
  useState,
} from "react"
import Editor, { type OnChange, type OnMount } from "@monaco-editor/react"
import { useDroppable } from "@dnd-kit/core"
import { RotateCcw, Search, ZoomIn, ZoomOut } from "lucide-react"
import type { editor } from "monaco-editor"
import { useTheme } from "next-themes"

import { Button } from "@pim/editor/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@pim/editor/components/ui/tooltip"
import { cn } from "@pim/editor/lib/utils"

import type { CacheFriendlyPrefix } from "@pim/core"
import type { PromptInlineCompletionProvider } from "@pim/editor/inline-completion"
import type {
  ParseResult,
  PromptShortcut,
  PromptVariable,
  SegmentDefinition,
  SeparatorDefinition,
  TextRange,
} from "@pim/core"
import {
  configurePromptLanguage,
  getPromptCompletionContext,
  PROMPT_LANGUAGE_ID,
  updatePromptMarkers,
  type PromptVariableStyle,
} from "../monaco/register-prompt-language"
import { PROMPT_EDITOR_THEME_NAMES } from "../monaco/setup-monaco"
import { registerPromptEditorThemes } from "../monaco/prompt-editor-theme"
import { registerPromptInlineCompletion } from "../monaco/register-inline-completion"
import { useVimMode, useVimModePreference } from "../hooks/use-vim-mode"
import { SegmentMoveHandle } from "./segment-move-handle"
import { VimModeBar } from "./vim-mode-bar"

type Monaco = typeof import("monaco-editor/esm/vs/editor/editor.api.js")

const DEFAULT_EDITOR_FONT_SIZE = 14
const MIN_EDITOR_FONT_SIZE = 10
const MAX_EDITOR_FONT_SIZE = 24

function changeTouchesRange(
  change: editor.IModelContentChangedEvent["changes"][number],
  range: TextRange
) {
  const changeEnd = change.rangeOffset + change.rangeLength
  if (change.rangeLength === 0) {
    return (
      change.rangeOffset >= range.startOffset &&
      change.rangeOffset <= range.endOffset
    )
  }
  return change.rangeOffset < range.endOffset && changeEnd > range.startOffset
}

export interface PromptEditorHandle {
  setDropClientY: (clientY: number) => number
  clearDropLine: () => void
  revealOffset: (offset: number) => void
  getLastLine: () => number
}

interface PromptEditorProps {
  content: string
  parsed: ParseResult
  separator: SeparatorDefinition
  variables: PromptVariable[]
  segments: SegmentDefinition[]
  shortcuts: PromptShortcut[]
  segmentTokenCounts: Record<string, number>
  tokenCountsAreEstimates: boolean
  cachePrefix: CacheFriendlyPrefix
  lockedSegmentNames: string[]
  onChange: (content: string) => void
  onToggleSegmentLock: (name: string) => void
  onLockedEdit: () => void
  inlineCompletionProvider?: PromptInlineCompletionProvider
  variableStyle?: PromptVariableStyle
  commentPrefix?: string
}

function PromptEditorComponent(
  {
    content,
    parsed,
    separator,
    variables,
    segments,
    shortcuts,
    segmentTokenCounts,
    tokenCountsAreEstimates,
    cachePrefix,
    lockedSegmentNames,
    onChange,
    onToggleSegmentLock,
    onLockedEdit,
    inlineCompletionProvider,
    variableStyle = "at",
    commentPrefix = "//",
  }: PromptEditorProps,
  ref: React.ForwardedRef<PromptEditorHandle>
) {
  const [editorInstance, setEditorInstance] =
    useState<editor.IStandaloneCodeEditor | null>(null)
  const [editorFontSize, setEditorFontSize] = useState(DEFAULT_EDITOR_FONT_SIZE)
  const vimStatusRef = useRef<HTMLDivElement>(null)
  const [isVimEnabled, setIsVimEnabled] = useVimModePreference()
  const { resolvedTheme } = useTheme()
  const [monacoInstance, setMonacoInstance] = useState<Monaco | null>(null)
  const [dropLine, setDropLine] = useState<number | null>(null)
  const [layoutRevision, refreshLayout] = useReducer((value) => value + 1, 0)
  const [lockedEditRevision, markLockedEdit] = useReducer(
    (value) => value + 1,
    0
  )
  const vimStatus = useVimMode(
    editorInstance,
    isVimEnabled,
    vimStatusRef,
    lockedEditRevision
  )
  const lockedEditRevertingRef = useRef(false)
  const lockedEditPendingRef = useRef(false)
  const { setNodeRef, isOver } = useDroppable({ id: "prompt-editor-drop" })
  const inlineCompletionContextRef = useRef({
    parsed,
    lockedSegmentNames,
    variables,
    separator,
    variableStyle,
    commentPrefix,
    isVimEnabled,
  })

  useEffect(() => {
    inlineCompletionContextRef.current = {
      parsed,
      lockedSegmentNames,
      variables,
      separator,
      variableStyle,
      commentPrefix,
      isVimEnabled,
    }
  }, [
    commentPrefix,
    isVimEnabled,
    lockedSegmentNames,
    parsed,
    separator,
    variableStyle,
    variables,
  ])

  const zoomOutEditor = useCallback(() => {
    setEditorFontSize((size) => Math.max(MIN_EDITOR_FONT_SIZE, size - 1))
  }, [])

  const zoomInEditor = useCallback(() => {
    setEditorFontSize((size) => Math.min(MAX_EDITOR_FONT_SIZE, size + 1))
  }, [])

  const handleMount = useCallback<OnMount>(
    (mountedEditor, mountedMonaco) => {
      registerPromptEditorThemes(mountedMonaco)
      mountedMonaco.editor.setTheme(
        resolvedTheme === "light"
          ? PROMPT_EDITOR_THEME_NAMES.light
          : PROMPT_EDITOR_THEME_NAMES.dark
      )
      setEditorInstance(mountedEditor)
      setMonacoInstance(mountedMonaco)
      mountedEditor.focus()
    },
    [resolvedTheme]
  )

  const runEditorAction = useCallback(
    (actionId: string) => {
      if (!editorInstance) return
      editorInstance.focus()
      editorInstance.trigger("prompt-workspace.toolbar", actionId, null)
    },
    [editorInstance]
  )

  useEffect(() => {
    if (!editorInstance || !monacoInstance) return

    const zoomOutAction = editorInstance.addAction({
      id: "prompt-workspace.zoom-out",
      label: "Zoom Out Editor",
      keybindings: [
        monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.Minus,
        monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.NumpadSubtract,
      ],
      run: zoomOutEditor,
    })
    const zoomInAction = editorInstance.addAction({
      id: "prompt-workspace.zoom-in",
      label: "Zoom In Editor",
      keybindings: [
        monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.Equal,
        monacoInstance.KeyMod.CtrlCmd |
          monacoInstance.KeyMod.Shift |
          monacoInstance.KeyCode.Equal,
        monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.NumpadAdd,
      ],
      run: zoomInEditor,
    })

    return () => {
      zoomOutAction.dispose()
      zoomInAction.dispose()
    }
  }, [editorInstance, monacoInstance, zoomInEditor, zoomOutEditor])

  useEffect(() => {
    if (!editorInstance) return
    const scroll = editorInstance.onDidScrollChange(refreshLayout)
    const layout = editorInstance.onDidLayoutChange(refreshLayout)
    const contentSize = editorInstance.onDidContentSizeChange(refreshLayout)
    return () => {
      scroll.dispose()
      layout.dispose()
      contentSize.dispose()
    }
  }, [editorInstance])

  useEffect(() => {
    if (!editorInstance || !monacoInstance) return
    const disposeLanguage = configurePromptLanguage(
      monacoInstance,
      separator,
      variables,
      segments,
      shortcuts,
      variableStyle,
      commentPrefix
    )
    const model = editorInstance.getModel()
    if (model) monacoInstance.editor.setModelLanguage(model, PROMPT_LANGUAGE_ID)
    return disposeLanguage
  }, [
    editorInstance,
    monacoInstance,
    segments,
    separator,
    shortcuts,
    variables,
    variableStyle,
    commentPrefix,
  ])

  useEffect(() => {
    if (!editorInstance || !monacoInstance || !inlineCompletionProvider) return

    return registerPromptInlineCompletion({
      monaco: monacoInstance,
      editorInstance,
      provider: inlineCompletionProvider,
      getContext: () => ({
        ...inlineCompletionContextRef.current,
        isVimInsertMode: () =>
          vimStatusRef.current?.textContent?.includes("--INSERT--") ?? false,
      }),
    }).dispose
  }, [editorInstance, inlineCompletionProvider, monacoInstance])

  useEffect(() => {
    if (!editorInstance) return

    const segmentTrigger =
      separator.mode === "heading"
        ? "#"
        : (separator.openStart.at(-1) ?? separator.openStart)
    let triggerTimer: number | null = null
    const subscription = editorInstance.onDidChangeModelContent((event) => {
      if (event.changes.length !== 1) return
      const insertedText = event.changes[0]?.text
      if (
        insertedText !== "@" &&
        insertedText !== "{" &&
        insertedText !== "\\" &&
        insertedText !== segmentTrigger
      )
        return

      if (triggerTimer !== null) window.clearTimeout(triggerTimer)
      triggerTimer = window.setTimeout(() => {
        const model = editorInstance.getModel()
        const position = editorInstance.getPosition()
        if (!model || !position) return

        const beforeCursor = model
          .getLineContent(position.lineNumber)
          .slice(0, position.column - 1)
        if (!getPromptCompletionContext(beforeCursor, separator, variableStyle))
          return

        editorInstance.trigger(
          "prompt-workspace",
          "editor.action.triggerSuggest",
          null
        )
      }, 0)
    })

    return () => {
      subscription.dispose()
      if (triggerTimer !== null) window.clearTimeout(triggerTimer)
    }
  }, [editorInstance, separator, variableStyle])

  useEffect(() => {
    if (!editorInstance) return
    const node = editorInstance.getDomNode()
    const model = editorInstance.getModel()
    if (!node || !model) return

    const handlePaste = (event: ClipboardEvent) => {
      const target = event.target
      if (
        !(target instanceof HTMLTextAreaElement) ||
        target.getAttribute("aria-label") !== "Editor content"
      ) {
        return
      }

      const text = event.clipboardData?.getData("text/plain")
      const selections = editorInstance.getSelections()
      if (!text || !selections?.length) return
      const versionBeforePaste = model.getVersionId()

      window.setTimeout(() => {
        if (model.getVersionId() !== versionBeforePaste) return
        editorInstance.pushUndoStop()
        editorInstance.executeEdits(
          "prompt-workspace.paste-fallback",
          selections.map((selection) => ({
            range: selection,
            text,
            forceMoveMarkers: true,
          }))
        )
        editorInstance.pushUndoStop()
      }, 0)
    }

    node.addEventListener("paste", handlePaste, true)
    return () => node.removeEventListener("paste", handlePaste, true)
  }, [editorInstance])

  useEffect(() => {
    const model = editorInstance?.getModel()
    if (!editorInstance || !model || model.getValue() === content) return
    editorInstance.pushUndoStop()
    editorInstance.executeEdits("prompt-workspace", [
      {
        range: model.getFullModelRange(),
        text: content,
        forceMoveMarkers: true,
      },
    ])
    editorInstance.pushUndoStop()
  }, [content, editorInstance])

  useEffect(() => {
    if (!editorInstance || !monacoInstance) return
    const model = editorInstance.getModel()
    if (!model) return
    const boundaryLine = Math.max(
      1,
      Math.min(cachePrefix.endLine, model.getLineCount())
    )
    const decorations = editorInstance.createDecorationsCollection(
      cachePrefix.endOffset > 0
        ? [
            {
              range: new monacoInstance.Range(boundaryLine, 1, boundaryLine, 1),
              options: {
                linesDecorationsClassName: "cache-friendly-boundary-marker",
                linesDecorationsTooltip: "Cache-friendly prefix ends here",
              },
            },
          ]
        : []
    )
    return () => decorations.clear()
  }, [
    cachePrefix.endLine,
    cachePrefix.endOffset,
    editorInstance,
    monacoInstance,
  ])

  useEffect(() => {
    if (!editorInstance || !monacoInstance) return
    const model = editorInstance.getModel()
    if (!model) return
    const decorations = editorInstance.createDecorationsCollection(
      parsed.segments
        .filter((segment) => lockedSegmentNames.includes(segment.name))
        .map((segment) => {
          const endLine = Math.min(
            segment.fullRange.endLine,
            model.getLineCount()
          )
          return {
            range: new monacoInstance.Range(
              segment.fullRange.startLine,
              1,
              endLine,
              model.getLineMaxColumn(endLine)
            ),
            options: {
              isWholeLine: true,
              className: "locked-segment-line",
              inlineClassName: "locked-segment-text",
            },
          }
        })
    )
    return () => decorations.clear()
  }, [editorInstance, lockedSegmentNames, monacoInstance, parsed.segments])

  useEffect(() => {
    if (!editorInstance || !monacoInstance) return
    const timer = window.setTimeout(() => {
      const model = editorInstance.getModel()
      if (model) updatePromptMarkers(monacoInstance, model, content, separator)
    }, 150)
    return () => window.clearTimeout(timer)
  }, [content, editorInstance, monacoInstance, separator])

  const resolveDropLine = useCallback(
    (clientY: number) => {
      if (!editorInstance) return 1
      const model = editorInstance.getModel()
      const node = editorInstance.getDomNode()
      if (!model || !node) return 1
      const bounds = node.getBoundingClientRect()
      if (clientY >= bounds.bottom) return model.getLineCount() + 1
      const target = editorInstance.getTargetAtClientPoint(
        bounds.left + 100,
        clientY
      )
      const line = target?.position?.lineNumber ?? model.getLineCount()
      const lineTop =
        editorInstance.getTopForLineNumber(line) - editorInstance.getScrollTop()
      const relativeY = clientY - bounds.top
      const lineHeight = editorInstance.getOption(
        monacoInstance?.editor.EditorOption.lineHeight ?? 67
      ) as number
      return relativeY > lineTop + lineHeight / 2 ? line + 1 : line
    },
    [editorInstance, monacoInstance]
  )

  useImperativeHandle(
    ref,
    () => ({
      setDropClientY(clientY) {
        const line = resolveDropLine(clientY)
        setDropLine(line)
        return line
      },
      clearDropLine() {
        setDropLine(null)
      },
      revealOffset(offset) {
        window.requestAnimationFrame(() => {
          const model = editorInstance?.getModel()
          if (!editorInstance || !model) return
          const position = model.getPositionAt(
            Math.min(offset, model.getValueLength())
          )
          editorInstance.setPosition(position)
          editorInstance.revealPositionInCenterIfOutsideViewport(position)
          editorInstance.focus()
        })
      },
      getLastLine() {
        return (editorInstance?.getModel()?.getLineCount() ?? 0) + 1
      },
    }),
    [editorInstance, resolveDropLine]
  )

  const handlePositions = editorInstance
    ? parsed.segments.map((segment) => ({
        key: segment.key,
        name: segment.name,
        top:
          editorInstance.getTopForLineNumber(segment.fullRange.startLine) -
          editorInstance.getScrollTop(),
        revision: layoutRevision,
        lockRevision: lockedEditRevision,
      }))
    : []

  let dropLineTop: number | null = null
  if (editorInstance && dropLine !== null) {
    const model = editorInstance.getModel()
    if (model) {
      dropLineTop =
        dropLine > model.getLineCount()
          ? editorInstance.getContentHeight() - editorInstance.getScrollTop()
          : editorInstance.getTopForLineNumber(dropLine) -
            editorInstance.getScrollTop()
      void layoutRevision
    }
  }

  const handleChange = useCallback<OnChange>(
    (value, event) => {
      if (lockedEditRevertingRef.current) {
        lockedEditRevertingRef.current = false
        lockedEditPendingRef.current = false
        onChange(value ?? "")
        return
      }

      const lockedRanges = parsed.segments
        .filter((segment) => lockedSegmentNames.includes(segment.name))
        .map((segment) => segment.fullRange)
      const touchesLockedSegment = event.changes.some((change) =>
        lockedRanges.some((range) => changeTouchesRange(change, range))
      )
      if (!touchesLockedSegment) {
        if (!lockedEditPendingRef.current) onChange(value ?? "")
        return
      }

      lockedEditPendingRef.current = true
      window.queueMicrotask(() => {
        if (!editorInstance) {
          lockedEditPendingRef.current = false
          return
        }
        lockedEditRevertingRef.current = true
        editorInstance.trigger("prompt-workspace", "undo", null)
        markLockedEdit()
        onLockedEdit()
      })
    },
    [
      editorInstance,
      lockedSegmentNames,
      onChange,
      onLockedEdit,
      parsed.segments,
    ]
  )

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative flex h-full min-h-0 flex-col overflow-hidden bg-background transition-shadow",
        isOver && "ring-2 ring-primary/30 ring-inset"
      )}
      data-testid="prompt-editor-drop"
    >
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-border bg-muted/40 px-2">
        <span className="font-mono text-[9px] tracking-wide text-muted-foreground uppercase">
          Prompt source
        </span>
        <div
          className="flex items-center gap-0.5"
          role="toolbar"
          aria-label="Editor tools"
        >
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="h-6 gap-1 px-1.5 text-[10px] text-muted-foreground hover:text-foreground"
            aria-label="Search editor"
            disabled={!editorInstance}
            onClick={() => runEditorAction("actions.find")}
          >
            <Search />
            <span>Find</span>
            <kbd className="border border-border bg-background px-1 font-mono text-[8px] leading-4 text-muted-foreground">
              Ctrl F
            </kbd>
          </Button>
          <span className="mx-1 h-3 w-px bg-border" aria-hidden="true" />
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Zoom out editor"
                  disabled={
                    !editorInstance || editorFontSize <= MIN_EDITOR_FONT_SIZE
                  }
                  onClick={zoomOutEditor}
                />
              }
            >
              <ZoomOut />
            </TooltipTrigger>
            <TooltipContent>Zoom out editor (Ctrl -)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Reset editor zoom"
                  disabled={
                    !editorInstance ||
                    editorFontSize === DEFAULT_EDITOR_FONT_SIZE
                  }
                  onClick={() => setEditorFontSize(DEFAULT_EDITOR_FONT_SIZE)}
                />
              }
            >
              <RotateCcw />
            </TooltipTrigger>
            <TooltipContent>Reset editor zoom</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Zoom in editor"
                  disabled={
                    !editorInstance || editorFontSize >= MAX_EDITOR_FONT_SIZE
                  }
                  onClick={zoomInEditor}
                />
              }
            >
              <ZoomIn />
            </TooltipTrigger>
            <TooltipContent>Zoom in editor (Ctrl +)</TooltipContent>
          </Tooltip>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        <Editor
          defaultValue={content}
          language={PROMPT_LANGUAGE_ID}
          theme={
            resolvedTheme === "light"
              ? PROMPT_EDITOR_THEME_NAMES.light
              : PROMPT_EDITOR_THEME_NAMES.dark
          }
          onChange={handleChange}
          onMount={handleMount}
          loading={
            <div className="p-4 text-sm text-muted-foreground">
              Loading editor…
            </div>
          }
          options={{
            automaticLayout: true,
            minimap: { enabled: false },
            glyphMargin: true,
            folding: true,
            foldingStrategy: "auto",
            showFoldingControls: "always",
            suggestOnTriggerCharacters: true,
            wordBasedSuggestions: "off",
            lineNumbersMinChars: 3,
            lineDecorationsWidth: 18,
            padding: { top: 12, bottom: 18 },
            fontSize: editorFontSize,
            lineHeight: Math.round(editorFontSize * (24 / 14)),
            scrollBeyondLastLine: false,
            renderLineHighlight: "line",
            wordWrap: "on",
            tabSize: 2,
            accessibilitySupport: "auto",
            fixedOverflowWidgets: true,
            inlineSuggest: {
              enabled: Boolean(inlineCompletionProvider),
              showToolbar: "onHover",
            },
            readOnly: false,
            domReadOnly: false,
            contextmenu: true,
          }}
        />

        {handlePositions.map((position) => (
          <SegmentMoveHandle
            key={position.key}
            segmentKey={position.key}
            name={position.name}
            top={position.top + 2}
            tokenCount={segmentTokenCounts[position.key] ?? 0}
            isEstimate={tokenCountsAreEstimates}
            isLocked={lockedSegmentNames.includes(position.name)}
            onToggleLock={onToggleSegmentLock}
          />
        ))}

        {cachePrefix.endOffset > 0 && (
          <span className="sr-only" aria-label="Cache-friendly boundary">
            Cache-friendly prefix ends at line {cachePrefix.endLine}
          </span>
        )}

        {dropLineTop !== null && (
          <div
            className="pointer-events-none absolute right-0 left-14 z-30 h-0.5 bg-primary"
            style={{ top: dropLineTop }}
            aria-hidden="true"
          />
        )}
      </div>

      <VimModeBar
        isEnabled={isVimEnabled}
        status={vimStatus}
        statusRef={vimStatusRef}
        onToggle={() => setIsVimEnabled((enabled) => !enabled)}
      />
    </div>
  )
}

export const PromptEditor = memo(forwardRef(PromptEditorComponent))
