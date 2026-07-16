import { useEffect, useState, type RefObject } from "react"
import type { editor } from "monaco-editor"

const VIM_MODE_STORAGE_KEY = "prompt-workspace:vim-mode"

export type VimModeStatus = "disabled" | "loading" | "ready" | "error"

function readVimModePreference() {
  try {
    return window.localStorage.getItem(VIM_MODE_STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

export function useVimModePreference() {
  const [isEnabled, setIsEnabled] = useState(readVimModePreference)

  useEffect(() => {
    try {
      window.localStorage.setItem(VIM_MODE_STORAGE_KEY, String(isEnabled))
    } catch {
      // Editing still works when storage is unavailable.
    }
  }, [isEnabled])

  return [isEnabled, setIsEnabled] as const
}

export function useVimMode(
  editorInstance: editor.IStandaloneCodeEditor | null,
  isEnabled: boolean,
  statusRef: RefObject<HTMLDivElement | null>,
  resetRevision = 0
) {
  const [status, setStatus] = useState<VimModeStatus>("disabled")

  useEffect(() => {
    const statusElement = statusRef.current
    if (!isEnabled || !editorInstance || !statusElement) {
      setStatus("disabled")
      return
    }

    let isDisposed = false
    let vimMode: { dispose(): void } | undefined
    setStatus("loading")

    void import("monaco-vim")
      .then(({ initVimMode }) => {
        if (isDisposed) return
        vimMode = initVimMode(editorInstance, statusElement)
        setStatus("ready")
        editorInstance.focus()
      })
      .catch(() => {
        if (!isDisposed) setStatus("error")
      })

    return () => {
      isDisposed = true
      vimMode?.dispose()
      statusElement.replaceChildren()
    }
  }, [editorInstance, isEnabled, resetRevision, statusRef])

  return status
}
