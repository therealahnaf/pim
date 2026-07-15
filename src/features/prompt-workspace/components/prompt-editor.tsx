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
import Editor, { type OnMount } from "@monaco-editor/react"
import { useDroppable } from "@dnd-kit/core"
import type { editor } from "monaco-editor"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"

import type { CacheFriendlyPrefix } from "../domain/cache-analysis"
import type {
  ParseResult,
  PromptShortcut,
  PromptVariable,
  SegmentDefinition,
  SeparatorDefinition,
} from "../domain/types"
import {
  configurePromptLanguage,
  getPromptCompletionContext,
  PROMPT_LANGUAGE_ID,
  updatePromptMarkers,
} from "../monaco/register-prompt-language"
import { PROMPT_EDITOR_THEME_NAMES } from "../monaco/setup-monaco"
import { SegmentMoveHandle } from "./segment-move-handle"

type Monaco = typeof import("monaco-editor/esm/vs/editor/editor.api.js")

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
  }: PromptEditorProps,
  ref: React.ForwardedRef<PromptEditorHandle>
) {
  const [editorInstance, setEditorInstance] =
    useState<editor.IStandaloneCodeEditor | null>(null)
  const { resolvedTheme } = useTheme()
  const [monacoInstance, setMonacoInstance] = useState<Monaco | null>(null)
  const [dropLine, setDropLine] = useState<number | null>(null)
  const [layoutRevision, refreshLayout] = useReducer((value) => value + 1, 0)
  const [lockedEditRevision, markLockedEdit] = useReducer(
    (value) => value + 1,
    0
  )
  const lockedEditRevertingRef = useRef(false)
  const { setNodeRef, isOver } = useDroppable({ id: "prompt-editor-drop" })

  const handleMount = useCallback<OnMount>((mountedEditor, mountedMonaco) => {
    setEditorInstance(mountedEditor)
    setMonacoInstance(mountedMonaco)
    mountedEditor.focus()
  }, [])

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
      shortcuts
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
  ])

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
        if (!getPromptCompletionContext(beforeCursor, separator)) return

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
  }, [editorInstance, separator])

  useEffect(() => {
    if (!editorInstance || lockedSegmentNames.length === 0) return
    const subscription = editorInstance.onDidChangeModelContent((event) => {
      if (lockedEditRevertingRef.current) {
        lockedEditRevertingRef.current = false
        return
      }
      const lockedRanges = parsed.segments
        .filter((segment) => lockedSegmentNames.includes(segment.name))
        .map((segment) => segment.fullRange)
      const touchesLockedSegment = event.changes.some((change) =>
        lockedRanges.some((range) => {
          const changeEnd = change.rangeOffset + change.rangeLength
          if (change.rangeLength === 0) {
            return (
              change.rangeOffset >= range.startOffset &&
              change.rangeOffset <= range.endOffset
            )
          }
          return (
            change.rangeOffset < range.endOffset &&
            changeEnd > range.startOffset
          )
        })
      )
      if (!touchesLockedSegment) return

      window.setTimeout(() => {
        lockedEditRevertingRef.current = true
        editorInstance.trigger("prompt-workspace", "undo", null)
        markLockedEdit()
        onLockedEdit()
      }, 0)
    })

    return () => subscription.dispose()
  }, [editorInstance, lockedSegmentNames, onLockedEdit, parsed.segments])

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
    const endPosition = model.getPositionAt(
      Math.min(cachePrefix.endOffset, model.getValueLength())
    )
    const decorations = editorInstance.createDecorationsCollection(
      cachePrefix.endOffset > 0
        ? [
            {
              range: new monacoInstance.Range(
                1,
                1,
                endPosition.lineNumber,
                endPosition.column
              ),
              options: {
                inlineClassName: "cache-friendly-prefix-text",
              },
            },
          ]
        : []
    )
    return () => decorations.clear()
  }, [cachePrefix.endOffset, editorInstance, monacoInstance])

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

  const handleChange = useCallback(
    (value: string | undefined) => onChange(value ?? ""),
    [onChange]
  )

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative h-full min-h-0 overflow-hidden bg-background transition-shadow",
        isOver && "ring-2 ring-primary/30 ring-inset"
      )}
      data-testid="prompt-editor-drop"
    >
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
          fontSize: 14,
          lineHeight: 24,
          scrollBeyondLastLine: false,
          renderLineHighlight: "line",
          wordWrap: "on",
          tabSize: 2,
          accessibilitySupport: "auto",
          fixedOverflowWidgets: true,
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
        <div
          className="pointer-events-none absolute bottom-2 left-14 z-20 border border-emerald-600/20 bg-emerald-50/90 px-2 py-1 text-[10px] text-emerald-900 shadow-sm dark:bg-emerald-950/80 dark:text-emerald-100"
          aria-label="Cache-friendly prefix"
        >
          Cache-friendly prefix
        </div>
      )}

      {dropLineTop !== null && (
        <div
          className="pointer-events-none absolute right-0 left-14 z-30 h-0.5 bg-primary"
          style={{ top: dropLineTop }}
          aria-hidden="true"
        />
      )}
    </div>
  )
}

export const PromptEditor = memo(forwardRef(PromptEditorComponent))
