import { useCallback } from "react"
import { toast } from "sonner"

import { compilePrompt } from "../domain/compiler"
import {
  serializeDocstring,
  serializeEscapedString,
  serializeFString,
  serializeRepairRequest,
} from "../domain/serializers"
import type { PromptIssue } from "../domain/issues"
import type { PromptWorkspace } from "../domain/types"
import {
  contentFromMarkdown,
  parseWorkspaceFile,
  serializeWorkspaceMarkdown,
} from "../domain/workspace-file"

interface UseWorkspaceFileActionsOptions {
  workspace: PromptWorkspace
  replaceWorkspace: (workspace: PromptWorkspace) => void
  importPlainContent: (content: string) => void
}

async function copyText(value: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value)
    return
  }

  const textarea = document.createElement("textarea")
  textarea.value = value
  textarea.style.position = "fixed"
  textarea.style.opacity = "0"
  document.body.appendChild(textarea)
  textarea.select()
  const copied = document.execCommand("copy")
  textarea.remove()
  if (!copied) throw new Error("Clipboard is unavailable")
}

export function useWorkspaceFileActions({
  workspace,
  replaceWorkspace,
  importPlainContent,
}: UseWorkspaceFileActionsOptions) {
  const copyEscaped = useCallback(async () => {
    try {
      await copyText(
        serializeEscapedString(
          compilePrompt(workspace.content, workspace.commentPrefix)
        )
      )
      toast.success("Escaped prompt copied.")
    } catch {
      toast.error("The prompt could not be copied.")
    }
  }, [workspace.commentPrefix, workspace.content])

  const copyFString = useCallback(async () => {
    try {
      await copyText(
        serializeFString(
          compilePrompt(workspace.content, workspace.commentPrefix),
          workspace.variables
        )
      )
      toast.success("Python f-string copied.")
    } catch {
      toast.error("The f-string could not be copied.")
    }
  }, [workspace.commentPrefix, workspace.content, workspace.variables])

  const copyDocstring = useCallback(async () => {
    try {
      await copyText(
        serializeDocstring(
          compilePrompt(workspace.content, workspace.commentPrefix)
        )
      )
      toast.success("Python docstring copied.")
    } catch {
      toast.error("The docstring could not be copied.")
    }
  }, [workspace.commentPrefix, workspace.content])

  const saveMarkdown = useCallback(() => {
    const blob = new Blob([serializeWorkspaceMarkdown(workspace)], {
      type: "text/markdown;charset=utf-8",
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = "prompt.md"
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    toast.success("Prompt saved as Markdown.")
  }, [workspace])

  const copyRepairRequest = useCallback(
    async (issues: PromptIssue[], providerLabel: string) => {
      try {
        await copyText(
          serializeRepairRequest(
            compilePrompt(workspace.content, workspace.commentPrefix),
            providerLabel,
            issues
          )
        )
        toast.success("Fix request copied.")
      } catch {
        toast.error("The fix request could not be copied.")
      }
    },
    [workspace.commentPrefix, workspace.content]
  )

  const importFile = useCallback(
    async (file: File) => {
      if (file.size > 2_000_000) {
        toast.error("Import files must be 2 MB or smaller.")
        return
      }

      try {
        const fileContent = await file.text()
        const importedWorkspace = parseWorkspaceFile(fileContent)
        if (importedWorkspace) {
          replaceWorkspace(importedWorkspace)
          toast.success("Prompt workspace imported.")
          return
        }

        importPlainContent(contentFromMarkdown(fileContent))
        toast.success("Prompt imported.")
      } catch {
        toast.error("The selected file could not be imported.")
      }
    },
    [importPlainContent, replaceWorkspace]
  )

  return {
    copyEscaped,
    copyFString,
    copyDocstring,
    copyRepairRequest,
    saveMarkdown,
    importFile,
  }
}
