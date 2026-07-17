import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import {
  sortDirectoryEntries,
  useMountedDirectory,
  validateEntryName,
  type DirectoryEntryNode,
} from "./use-mounted-directory"

interface MockFileHandle extends FileSystemFileHandle {
  readContent: () => string
}

function createMockFileHandle(name: string, initialContent: string) {
  let content = initialContent
  return {
    kind: "file",
    name,
    getFile: vi.fn(async () => new File([content], name)),
    createWritable: vi.fn(async () => ({
      write: async (nextContent: FileSystemWriteChunkType) => {
        content = String(nextContent)
      },
      close: async () => undefined,
    })),
    isSameEntry: vi.fn(async () => false),
    readContent: () => content,
  } as unknown as MockFileHandle
}

function createMockDirectoryHandle(
  name: string,
  initialEntries: Record<string, FileSystemHandle>
) {
  const entries = new Map(Object.entries(initialEntries))
  const handle = {
    kind: "directory",
    name,
    async *entries() {
      yield* entries.entries()
    },
    getFileHandle: vi.fn(
      async (entryName: string, options?: { create?: boolean }) => {
        const existing = entries.get(entryName)
        if (existing?.kind === "file") return existing
        if (!options?.create) throw new DOMException("Missing", "NotFoundError")
        const file = createMockFileHandle(entryName, "")
        entries.set(entryName, file)
        return file
      }
    ),
    getDirectoryHandle: vi.fn(
      async (entryName: string, options?: { create?: boolean }) => {
        const existing = entries.get(entryName)
        if (existing?.kind === "directory") return existing
        if (!options?.create) {
          throw new DOMException("Missing", "NotFoundError")
        }
        const directory = createMockDirectoryHandle(entryName, {})
        entries.set(entryName, directory)
        return directory
      }
    ),
    isSameEntry: vi.fn(async () => false),
    resolve: vi.fn(async () => null),
    removeEntry: vi.fn(),
    values: vi.fn(),
    keys: vi.fn(),
    [Symbol.asyncIterator]: vi.fn(),
  }
  return handle as unknown as FileSystemDirectoryHandle
}

afterEach(() => {
  Reflect.deleteProperty(window, "showDirectoryPicker")
})

describe("mounted directory workspace", () => {
  it("validates portable entry names and sorts folders before files", () => {
    expect(validateEntryName("prompt.md")).toBeNull()
    expect(validateEntryName("bad/name")).toMatch(/control characters/)
    expect(validateEntryName("..")).toMatch(/different name/)

    const entries = sortDirectoryEntries([
      { kind: "file", name: "z.md", path: "z.md" },
      { kind: "directory", name: "prompts", path: "prompts" },
      { kind: "file", name: "a.md", path: "a.md" },
    ] as DirectoryEntryNode[])
    expect(entries.map((entry) => entry.name)).toEqual([
      "prompts",
      "a.md",
      "z.md",
    ])
  })

  it("mounts, opens, saves, and creates directory entries", async () => {
    const promptFile = createMockFileHandle(
      "prompt.md",
      "<role>\nMounted prompt\n</role>"
    )
    const promptsDirectory = createMockDirectoryHandle("prompts", {})
    const root = createMockDirectoryHandle("workspace", {
      "prompt.md": promptFile,
      prompts: promptsDirectory,
    })
    Object.defineProperty(window, "showDirectoryPicker", {
      configurable: true,
      value: vi.fn(async () => root),
    })
    const onOpenContent = vi.fn()
    const { result, rerender } = renderHook(
      ({ content }) => useMountedDirectory(content, onOpenContent),
      { initialProps: { content: "Initial editor content" } }
    )

    await act(async () => {
      expect(await result.current.mountDirectory()).toBe(true)
    })
    expect(result.current.directory?.name).toBe("workspace")
    expect(
      result.current.directory?.entries.map((entry) => entry.name)
    ).toEqual(["prompts", "prompt.md"])

    const fileEntry = result.current.directory?.entries.find(
      (entry) => entry.kind === "file"
    )
    if (!fileEntry || fileEntry.kind !== "file") {
      throw new Error("Mounted file was not found")
    }
    await act(async () => {
      expect(await result.current.openFile(fileEntry)).toBe(true)
    })
    expect(onOpenContent).toHaveBeenCalledWith(
      "<role>\nMounted prompt\n</role>"
    )

    rerender({ content: "<role>\nEdited prompt\n</role>" })
    expect(result.current.isDirty).toBe(true)
    await act(async () => {
      expect(await result.current.saveActiveFile()).toBe(true)
    })
    expect(promptFile.readContent()).toBe("<role>\nEdited prompt\n</role>")
    expect(result.current.isDirty).toBe(false)

    await act(async () => {
      expect(await result.current.createFile("new-prompt.md")).toBe(true)
      expect(await result.current.createDirectory("archive")).toBe(true)
    })
    expect(
      result.current.directory?.entries.map((entry) => entry.name)
    ).toEqual(["archive", "prompts", "new-prompt.md", "prompt.md"])
  })

  it("recognizes a PIM workspace and maps the active prompt file", async () => {
    const supportPrompt = createMockFileHandle(
      "support.prompt.md",
      "## Role\nYou are a support specialist."
    )
    const agentsDirectory = createMockDirectoryHandle("agents", {
      "support.prompt.md": supportPrompt,
    })
    const promptsDirectory = createMockDirectoryHandle("prompts", {
      agents: agentsDirectory,
    })
    const configFile = createMockFileHandle(
      "pim.yaml",
      `spec: pim/v0.1
workspace:
  name: support
  promptDirectory: prompts
agents:
  support: agents/support.prompt.md
variables:
  customer_name:
    required: true
`
    )
    const root = createMockDirectoryHandle("support", {
      "pim.yaml": configFile,
      prompts: promptsDirectory,
    })
    Object.defineProperty(window, "showDirectoryPicker", {
      configurable: true,
      value: vi.fn(async () => root),
    })
    const onOpenContent = vi.fn()
    const { result } = renderHook(() =>
      useMountedDirectory("Initial editor content", onOpenContent)
    )

    await act(async () => {
      expect(await result.current.mountDirectory()).toBe(true)
    })
    expect(result.current.pimWorkspaceStatus).toBe("ready")
    expect(result.current.pimConfig?.workspace.name).toBe("support")
    expect(result.current.pimConfigDiagnostics).toEqual([])

    const mountedConfig = result.current.pimConfig
    if (!mountedConfig) throw new Error("PIM config was not loaded")
    await act(async () => {
      expect(
        await result.current.savePimConfig({
          ...mountedConfig,
          variables: {
            ...mountedConfig.variables,
            locale: {
              required: false,
              requestSpecific: false,
              default: "en-US",
            },
          },
        })
      ).toBe(true)
    })
    expect(result.current.pimConfig?.variables.locale?.default).toBe("en-US")
    expect(configFile.readContent()).toContain("locale:")

    const promptRoot = result.current.directory?.entries.find(
      (entry) => entry.kind === "directory" && entry.name === "prompts"
    )
    if (!promptRoot || promptRoot.kind !== "directory") {
      throw new Error("Prompt directory was not found")
    }
    await act(async () => {
      expect(await result.current.expandDirectory(promptRoot.path)).toBe(true)
    })
    const expandedPromptRoot = result.current.directory?.entries.find(
      (entry) => entry.path === "prompts" && entry.kind === "directory"
    )
    if (!expandedPromptRoot || expandedPromptRoot.kind !== "directory") {
      throw new Error("Expanded prompt directory was not found")
    }
    const agentsEntry = expandedPromptRoot.children?.find(
      (entry) => entry.path === "prompts/agents"
    )
    if (!agentsEntry || agentsEntry.kind !== "directory") {
      throw new Error("Agent prompt directory was not found")
    }
    await act(async () => {
      expect(await result.current.expandDirectory(agentsEntry.path)).toBe(true)
    })
    const refreshedPromptRoot = result.current.directory?.entries.find(
      (entry) => entry.path === "prompts" && entry.kind === "directory"
    )
    if (!refreshedPromptRoot || refreshedPromptRoot.kind !== "directory") {
      throw new Error("Refreshed prompt directory was not found")
    }
    const expandedAgentsEntry = refreshedPromptRoot.children?.find(
      (entry) => entry.path === "prompts/agents"
    )
    if (!expandedAgentsEntry || expandedAgentsEntry.kind !== "directory") {
      throw new Error("Expanded agent prompt directory was not found")
    }
    const promptEntry = expandedAgentsEntry.children?.find(
      (entry) => entry.path === "prompts/agents/support.prompt.md"
    )
    if (!promptEntry || promptEntry.kind !== "file") {
      throw new Error("Mapped prompt file was not found")
    }
    await act(async () => {
      expect(await result.current.openFile(promptEntry)).toBe(true)
    })

    expect(onOpenContent).toHaveBeenCalledWith(
      "## Role\nYou are a support specialist."
    )
    expect(result.current.activeMappings).toEqual([
      expect.objectContaining({ kind: "agents", name: "support" }),
    ])
  })

  it("identifies a mounted directory without pim.yaml", async () => {
    const root = createMockDirectoryHandle("legacy", {
      "prompt.md": createMockFileHandle("prompt.md", "Legacy prompt"),
    })
    Object.defineProperty(window, "showDirectoryPicker", {
      configurable: true,
      value: vi.fn(async () => root),
    })
    const { result } = renderHook(() => useMountedDirectory("", vi.fn()))

    await act(async () => {
      expect(await result.current.mountDirectory()).toBe(true)
    })
    expect(result.current.pimWorkspaceStatus).toBe("missing-config")
    expect(result.current.pimConfig).toBeNull()

    await act(async () => {
      expect(await result.current.initializePimWorkspace()).toBe(true)
    })
    expect(result.current.pimWorkspaceStatus).toBe("ready")
    expect(result.current.pimConfig?.workspace.name).toBe("legacy")
    expect(
      result.current.directory?.entries.map((entry) => entry.name)
    ).toEqual(["agents", "pim.yaml", "prompt.md"])
  })
})
