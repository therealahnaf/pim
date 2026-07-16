import { useCallback, useMemo, useRef, useState } from "react"

import {
  findPimMappingsForPath,
  parsePimConfig,
  PIM_CONFIG_FILE,
  type PimConfig,
  type PimConfigDiagnostic,
} from "../domain/pim-config"

export type DirectoryEntryNode =
  | {
      kind: "directory"
      name: string
      path: string
      handle: FileSystemDirectoryHandle
      children?: DirectoryEntryNode[]
    }
  | {
      kind: "file"
      name: string
      path: string
      handle: FileSystemFileHandle
    }

interface MountedDirectory {
  name: string
  handle: FileSystemDirectoryHandle
  entries: DirectoryEntryNode[]
}

interface ActiveFile {
  name: string
  path: string
  handle: FileSystemFileHandle
  savedContent: string
}

export type PimWorkspaceStatus =
  "unmounted" | "ready" | "missing-config" | "invalid-config"

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options?: {
    id?: string
    mode?: "read" | "readwrite"
  }) => Promise<FileSystemDirectoryHandle>
}

function joinPath(parentPath: string, name: string) {
  return parentPath ? `${parentPath}/${name}` : name
}

function parentPath(path: string) {
  const separatorIndex = path.lastIndexOf("/")
  return separatorIndex === -1 ? "" : path.slice(0, separatorIndex)
}

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  return "The directory operation could not be completed."
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError"
}

export function validateEntryName(value: string) {
  const name = value.trim()
  if (!name) return "Enter a name."
  if (name === "." || name === "..") return "Choose a different name."
  const hasControlCharacter = Array.from(name).some(
    (character) => character.charCodeAt(0) < 32
  )
  if (/[\\/:*?"<>|]/.test(name) || hasControlCharacter) {
    return "Names cannot contain file-system control characters."
  }
  return null
}

export function sortDirectoryEntries(entries: DirectoryEntryNode[]) {
  return [...entries].sort((left, right) => {
    if (left.kind !== right.kind) return left.kind === "directory" ? -1 : 1
    return left.name.localeCompare(right.name, undefined, {
      numeric: true,
      sensitivity: "base",
    })
  })
}

function replaceDirectoryChildren(
  entries: DirectoryEntryNode[],
  path: string,
  children: DirectoryEntryNode[]
): DirectoryEntryNode[] {
  return entries.map((entry) => {
    if (entry.kind !== "directory") return entry
    if (entry.path === path) return { ...entry, children }
    if (!entry.children) return entry
    return {
      ...entry,
      children: replaceDirectoryChildren(entry.children, path, children),
    }
  })
}

function directoryChildrenAt(
  entries: DirectoryEntryNode[],
  path: string
): DirectoryEntryNode[] | undefined {
  if (!path) return entries
  for (const entry of entries) {
    if (entry.kind !== "directory") continue
    if (entry.path === path) return entry.children
    if (entry.children) {
      const nested = directoryChildrenAt(entry.children, path)
      if (nested) return nested
    }
  }
  return undefined
}

async function readDirectoryEntries(
  handle: FileSystemDirectoryHandle,
  path: string
) {
  const entries: DirectoryEntryNode[] = []
  for await (const [name, entryHandle] of handle.entries()) {
    const entryPath = joinPath(path, name)
    entries.push(
      entryHandle.kind === "directory"
        ? {
            kind: "directory",
            name,
            path: entryPath,
            handle: entryHandle,
          }
        : {
            kind: "file",
            name,
            path: entryPath,
            handle: entryHandle,
          }
    )
  }
  return sortDirectoryEntries(entries)
}

async function writeFile(handle: FileSystemFileHandle, content: string) {
  const writable = await handle.createWritable()
  await writable.write(content)
  await writable.close()
}

async function inspectPimWorkspace(entries: DirectoryEntryNode[]) {
  const configEntry = entries.find(
    (entry) => entry.kind === "file" && entry.name === PIM_CONFIG_FILE
  )
  if (!configEntry || configEntry.kind !== "file") {
    return {
      status: "missing-config" as const,
      config: null,
      diagnostics: [] as PimConfigDiagnostic[],
    }
  }

  const file = await configEntry.handle.getFile()
  const parsed = parsePimConfig(await file.text())
  return parsed.ok
    ? {
        status: "ready" as const,
        config: parsed.config,
        diagnostics: parsed.diagnostics,
      }
    : {
        status: "invalid-config" as const,
        config: null,
        diagnostics: parsed.diagnostics,
      }
}

export function useMountedDirectory(
  editorContent: string,
  onOpenContent: (content: string) => void
) {
  const [directory, setDirectory] = useState<MountedDirectory | null>(null)
  const [activeFile, setActiveFile] = useState<ActiveFile | null>(null)
  const [selectedDirectoryPath, setSelectedDirectoryPath] = useState("")
  const [loadingPaths, setLoadingPaths] = useState<Set<string>>(new Set())
  const [isMounting, setIsMounting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pimConfig, setPimConfig] = useState<PimConfig | null>(null)
  const [pimConfigDiagnostics, setPimConfigDiagnostics] = useState<
    PimConfigDiagnostic[]
  >([])
  const [pimWorkspaceStatus, setPimWorkspaceStatus] =
    useState<PimWorkspaceStatus>("unmounted")
  const directoryHandles = useRef(new Map<string, FileSystemDirectoryHandle>())

  const isSupported =
    typeof window !== "undefined" &&
    typeof (window as DirectoryPickerWindow).showDirectoryPicker === "function"
  const isDirty = activeFile ? editorContent !== activeFile.savedContent : false

  const setPathLoading = useCallback((path: string, loading: boolean) => {
    setLoadingPaths((current) => {
      const next = new Set(current)
      if (loading) next.add(path)
      else next.delete(path)
      return next
    })
  }, [])

  const updatePimWorkspaceState = useCallback(
    async (entries: DirectoryEntryNode[]) => {
      const inspection = await inspectPimWorkspace(entries)
      setPimWorkspaceStatus(inspection.status)
      setPimConfig(inspection.config)
      setPimConfigDiagnostics(inspection.diagnostics)
      return inspection
    },
    []
  )

  const refreshDirectory = useCallback(
    async (path = "") => {
      const handle = directoryHandles.current.get(path)
      if (!handle) return false

      setPathLoading(path, true)
      setError(null)
      try {
        const entries = await readDirectoryEntries(handle, path)
        for (const entry of entries) {
          if (entry.kind === "directory") {
            directoryHandles.current.set(entry.path, entry.handle)
          }
        }
        setDirectory((current) => {
          if (!current) return current
          return {
            ...current,
            entries:
              path === ""
                ? entries
                : replaceDirectoryChildren(current.entries, path, entries),
          }
        })
        if (path === "") await updatePimWorkspaceState(entries)
        return true
      } catch (nextError) {
        setError(errorMessage(nextError))
        return false
      } finally {
        setPathLoading(path, false)
      }
    },
    [setPathLoading, updatePimWorkspaceState]
  )

  const saveActiveFile = useCallback(async () => {
    if (!activeFile || !isDirty) return true
    setIsSaving(true)
    setError(null)
    try {
      await writeFile(activeFile.handle, editorContent)
      setActiveFile((current) =>
        current?.path === activeFile.path
          ? { ...current, savedContent: editorContent }
          : current
      )
      return true
    } catch (nextError) {
      setError(errorMessage(nextError))
      return false
    } finally {
      setIsSaving(false)
    }
  }, [activeFile, editorContent, isDirty])

  const mountDirectory = useCallback(async () => {
    const picker = (window as DirectoryPickerWindow).showDirectoryPicker
    if (!picker) {
      setError("Directory mounting requires a Chromium-based browser.")
      return false
    }

    setIsMounting(true)
    setError(null)
    try {
      if (!(await saveActiveFile())) return false
      const handle = await picker({
        id: "prompt-compiler-workspace",
        mode: "readwrite",
      })
      directoryHandles.current = new Map([["", handle]])
      const entries = await readDirectoryEntries(handle, "")
      for (const entry of entries) {
        if (entry.kind === "directory") {
          directoryHandles.current.set(entry.path, entry.handle)
        }
      }
      setDirectory({ name: handle.name, handle, entries })
      setActiveFile(null)
      setSelectedDirectoryPath("")
      await updatePimWorkspaceState(entries)
      return true
    } catch (nextError) {
      if (!isAbortError(nextError)) setError(errorMessage(nextError))
      return false
    } finally {
      setIsMounting(false)
    }
  }, [saveActiveFile, updatePimWorkspaceState])

  const expandDirectory = useCallback(
    async (path: string) => {
      if (directoryChildrenAt(directory?.entries ?? [], path) !== undefined) {
        return true
      }
      return refreshDirectory(path)
    },
    [directory?.entries, refreshDirectory]
  )

  const openFile = useCallback(
    async (entry: Extract<DirectoryEntryNode, { kind: "file" }>) => {
      if (entry.path === activeFile?.path) return true
      if (!(await saveActiveFile())) return false

      setError(null)
      try {
        const file = await entry.handle.getFile()
        const content = await file.text()
        setActiveFile({
          name: entry.name,
          path: entry.path,
          handle: entry.handle,
          savedContent: content,
        })
        setSelectedDirectoryPath(parentPath(entry.path))
        onOpenContent(content)
        return true
      } catch (nextError) {
        setError(errorMessage(nextError))
        return false
      }
    },
    [activeFile?.path, onOpenContent, saveActiveFile]
  )

  const createEntry = useCallback(
    async (kind: "file" | "directory", value: string) => {
      if (!directory) return false
      const name = value.trim()
      const validationError = validateEntryName(name)
      if (validationError) {
        setError(validationError)
        return false
      }

      const targetHandle = directoryHandles.current.get(selectedDirectoryPath)
      if (!targetHandle) {
        setError("Select a mounted directory before creating an entry.")
        return false
      }
      const siblings = directoryChildrenAt(
        directory.entries,
        selectedDirectoryPath
      )
      if (siblings?.some((entry) => entry.name === name)) {
        setError(`“${name}” already exists in this directory.`)
        return false
      }

      setError(null)
      try {
        if (kind === "directory") {
          const handle = await targetHandle.getDirectoryHandle(name, {
            create: true,
          })
          directoryHandles.current.set(
            joinPath(selectedDirectoryPath, name),
            handle
          )
        } else {
          await targetHandle.getFileHandle(name, { create: true })
        }
        return refreshDirectory(selectedDirectoryPath)
      } catch (nextError) {
        setError(errorMessage(nextError))
        return false
      }
    },
    [directory, refreshDirectory, selectedDirectoryPath]
  )

  const clearError = useCallback(() => setError(null), [])

  const activeMappings = useMemo(
    () =>
      pimConfig && activeFile
        ? findPimMappingsForPath(pimConfig, activeFile.path)
        : [],
    [activeFile, pimConfig]
  )

  return useMemo(
    () => ({
      directory,
      activeFile,
      selectedDirectoryPath,
      loadingPaths,
      isSupported,
      isMounting,
      isSaving,
      isDirty,
      error,
      pimConfig,
      pimConfigDiagnostics,
      pimWorkspaceStatus,
      activeMappings,
      mountDirectory,
      refreshDirectory,
      expandDirectory,
      openFile,
      selectDirectory: setSelectedDirectoryPath,
      createFile: (name: string) => createEntry("file", name),
      createDirectory: (name: string) => createEntry("directory", name),
      saveActiveFile,
      clearError,
    }),
    [
      activeFile,
      createEntry,
      directory,
      error,
      expandDirectory,
      isDirty,
      isMounting,
      isSaving,
      isSupported,
      loadingPaths,
      mountDirectory,
      openFile,
      pimConfig,
      pimConfigDiagnostics,
      pimWorkspaceStatus,
      activeMappings,
      refreshDirectory,
      saveActiveFile,
      selectedDirectoryPath,
      clearError,
    ]
  )
}

export type MountedDirectoryController = ReturnType<typeof useMountedDirectory>
