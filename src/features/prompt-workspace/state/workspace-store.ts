import { create } from "zustand"
import { persist } from "zustand/middleware"

import { BUILT_IN_SEGMENTS } from "../domain/built-in-segments"
import { BUILT_IN_SHORTCUTS } from "../domain/built-in-shortcuts"
import { DEFAULT_MODEL, getModel, getModelsForProvider } from "../domain/models"
import { parsePrompt } from "../domain/parser"
import type { PimConfig } from "../domain/pim-config"
import { configureSegmentLibraryForProvider } from "../domain/provider-presets"
import { DEFAULT_SEPARATOR, SEPARATOR_PRESETS } from "../domain/separators"
import {
  insertSegmentAtLine,
  migrateSeparators,
  moveSegmentToLine,
  type TextTransaction,
} from "../domain/text-transactions"
import type {
  PromptVariable,
  PromptWorkspace,
  ProviderId,
  SegmentDefinition,
  SeparatorDefinition,
} from "../domain/types"

const DEFAULT_CONTENT = `<role>
You are a senior software engineer.
</role>
<personality>
You are friendly.
</personality>
<guardrails>
DO NOT write buzzwords.
</guardrails>
<main_task>
Ask the user @name.
</main_task>
<example>
user: hi
assistant: hello
</example>`

const DEFAULT_VARIABLES: PromptVariable[] = [
  { id: "variable:name", name: "name" },
  { id: "variable:birth_date", name: "birth_date" },
  { id: "variable:age", name: "age" },
]

const INITIAL_WORKSPACE: PromptWorkspace = {
  schemaVersion: 1,
  content: DEFAULT_CONTENT,
  commentPrefix: "//",
  segmentLibrary: BUILT_IN_SEGMENTS,
  shortcuts: BUILT_IN_SHORTCUTS,
  variables: DEFAULT_VARIABLES,
  separator: DEFAULT_SEPARATOR,
  selectedProviderId: DEFAULT_MODEL.providerId,
  selectedModelId: DEFAULT_MODEL.id,
  lockedSegmentNames: [],
}

const PIM_WORKBENCH_STORAGE_KEY = "pim-workbench-v1"
const LEGACY_WORKBENCH_STORAGE_KEY = "prompt-editor-workspace-v1"

function migrateLegacyWorkbenchStorage() {
  if (typeof window === "undefined") return
  try {
    if (window.localStorage.getItem(PIM_WORKBENCH_STORAGE_KEY)) return
    const legacy = window.localStorage.getItem(LEGACY_WORKBENCH_STORAGE_KEY)
    if (legacy) window.localStorage.setItem(PIM_WORKBENCH_STORAGE_KEY, legacy)
  } catch {
    // Storage can be unavailable in privacy-restricted browser contexts.
  }
}

migrateLegacyWorkbenchStorage()

function createId(prefix: string) {
  const suffix =
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
  return `${prefix}:${suffix}`
}

function displayName(name: string) {
  return name
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function syncDocumentSegments(
  segmentLibrary: SegmentDefinition[],
  discoveredNames: string[]
) {
  const discovered = new Set(discoveredNames)
  const stableSegments = segmentLibrary.filter(
    (segment) => segment.origin !== "document"
  )
  const stableNames = new Set(stableSegments.map((segment) => segment.name))
  const retainedDocumentSegments = segmentLibrary.filter((segment) => {
    if (segment.origin !== "document" || !discovered.has(segment.name)) {
      return false
    }
    const automaticBase = segment.name.match(/^(.*)_\d+$/)?.[1]
    return !automaticBase || !stableNames.has(automaticBase)
  })
  const synchronized = [...stableSegments, ...retainedDocumentSegments]
  const existingNames = new Set(synchronized.map((segment) => segment.name))

  for (const name of discovered) {
    if (existingNames.has(name)) continue
    const automaticBase = name.match(/^(.*)_\d+$/)?.[1]
    if (automaticBase && existingNames.has(automaticBase)) continue
    existingNames.add(name)
    synchronized.push({
      id: createId("document-segment"),
      name,
      label: displayName(name),
      origin: "document",
    })
  }

  const unchanged =
    synchronized.length === segmentLibrary.length &&
    synchronized.every(
      (segment, index) => segment.id === segmentLibrary[index]?.id
    )
  return unchanged ? segmentLibrary : synchronized
}

function shortcutsFromPimConfig(config: PimConfig) {
  const builtInTexts = new Set(
    BUILT_IN_SHORTCUTS.map((shortcut) => shortcut.text)
  )
  const configured = Object.entries(config.shortcuts)
    .filter(([, text]) => !builtInTexts.has(text))
    .map(([name, text]) => ({
      id: `pim-shortcut:${name}`,
      text,
      origin: "custom" as const,
    }))
  return [...BUILT_IN_SHORTCUTS, ...configured]
}

function segmentsFromPimConfig(config: PimConfig) {
  const builtIns = BUILT_IN_SEGMENTS.map((segment) => {
    const configured = config.segments[segment.name]
    return configured
      ? {
          ...segment,
          label: configured.label ?? segment.label,
          requestSpecific: configured.requestSpecific,
        }
      : segment
  })
  const custom = Object.entries(config.segments)
    .filter(([name]) => !BUILT_IN_SEGMENTS.some((item) => item.name === name))
    .map(([name, segment]) => ({
      id: `pim-segment:${name}`,
      name,
      label: segment.label ?? displayName(name),
      origin: "custom" as const,
      requestSpecific: segment.requestSpecific,
    }))
  return [...builtIns, ...custom]
}

interface WorkspaceActions {
  setContent: (content: string) => void
  addSegment: (name: string, label: string, requestSpecific: boolean) => void
  removeSegment: (id: string) => void
  addShortcut: (text: string) => void
  removeShortcut: (id: string) => void
  addVariable: (name: string) => void
  removeVariable: (id: string) => void
  setSelectedModel: (modelId: string) => void
  setProvider: (providerId: ProviderId) => void
  toggleSegmentLock: (name: string) => void
  changeSeparator: (separator: SeparatorDefinition) => boolean
  insertSegment: (
    baseName: string,
    lineNumber: number
  ) => (TextTransaction & { instanceName: string }) | null
  moveSegment: (sourceKey: string, targetLine: number) => TextTransaction | null
  replaceWorkspace: (workspace: PromptWorkspace) => void
  importPlainContent: (content: string) => void
  applyPimConfig: (config: PimConfig) => void
}

export type WorkspaceStore = PromptWorkspace & WorkspaceActions

export const useWorkspaceStore = create<WorkspaceStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_WORKSPACE,
      setContent: (content) =>
        set((state) => {
          const parsed = parsePrompt(content, state.separator)
          return {
            content,
            segmentLibrary: syncDocumentSegments(
              state.segmentLibrary,
              parsed.discoveredNames
            ),
          }
        }),
      addSegment: (name, label, requestSpecific) =>
        set((state) => ({
          segmentLibrary: [
            ...state.segmentLibrary,
            {
              id: createId("segment"),
              name,
              label,
              origin: "custom",
              requestSpecific,
            },
          ],
        })),
      removeSegment: (id) =>
        set((state) => ({
          segmentLibrary: state.segmentLibrary.filter(
            (segment) => segment.id !== id || segment.origin === "built-in"
          ),
        })),
      addShortcut: (text) =>
        set((state) => ({
          shortcuts: [
            ...state.shortcuts,
            { id: createId("shortcut"), text: text.trim(), origin: "custom" },
          ],
        })),
      removeShortcut: (id) =>
        set((state) => ({
          shortcuts: state.shortcuts.filter((shortcut) => shortcut.id !== id),
        })),
      addVariable: (name) =>
        set((state) => ({
          variables: [...state.variables, { id: createId("variable"), name }],
        })),
      removeVariable: (id) =>
        set((state) => ({
          variables: state.variables.filter((variable) => variable.id !== id),
        })),
      setSelectedModel: (selectedModelId) => {
        const model = getModel(selectedModelId)
        set({ selectedModelId: model.id, selectedProviderId: model.providerId })
      },
      setProvider: (selectedProviderId) =>
        set((state) => {
          const firstModel = getModelsForProvider(selectedProviderId)[0]
          return {
            selectedProviderId,
            selectedModelId: firstModel?.id ?? state.selectedModelId,
            segmentLibrary: configureSegmentLibraryForProvider(
              state.segmentLibrary,
              selectedProviderId
            ),
          }
        }),
      toggleSegmentLock: (name) =>
        set((state) => ({
          lockedSegmentNames: state.lockedSegmentNames.includes(name)
            ? state.lockedSegmentNames.filter((item) => item !== name)
            : [...state.lockedSegmentNames, name],
        })),
      changeSeparator: (separator) => {
        const state = get()
        if (state.lockedSegmentNames.length) return false
        const migrated = migrateSeparators(
          state.content,
          state.separator,
          separator
        )
        if (migrated === null) return false
        set({ content: migrated, separator })
        return true
      },
      insertSegment: (baseName, lineNumber) => {
        const state = get()
        const transaction = insertSegmentAtLine(
          state.content,
          baseName,
          lineNumber,
          state.separator
        )
        set({ content: transaction.content })
        return transaction
      },
      moveSegment: (sourceKey, targetLine) => {
        const state = get()
        const sourceName = sourceKey.slice(0, sourceKey.lastIndexOf(":"))
        if (state.lockedSegmentNames.includes(sourceName)) return null
        const transaction = moveSegmentToLine(
          state.content,
          sourceKey,
          targetLine,
          state.separator
        )
        if (transaction) set({ content: transaction.content })
        return transaction
      },
      replaceWorkspace: (workspace) => set(workspace),
      importPlainContent: (content) =>
        set((state) => {
          const parsed = parsePrompt(content, state.separator)
          return {
            content,
            segmentLibrary: syncDocumentSegments(
              state.segmentLibrary,
              parsed.discoveredNames
            ),
          }
        }),
      applyPimConfig: (config) =>
        set((state) => {
          const separator = SEPARATOR_PRESETS.markdown
          const parsed = parsePrompt(state.content, separator)
          return {
            commentPrefix: config.source.commentPrefix,
            segmentLibrary: syncDocumentSegments(
              segmentsFromPimConfig(config),
              parsed.discoveredNames
            ),
            shortcuts: shortcutsFromPimConfig(config),
            variables: Object.keys(config.variables).map((name) => ({
              id: `pim-variable:${name}`,
              name,
            })),
            separator,
          }
        }),
    }),
    {
      name: PIM_WORKBENCH_STORAGE_KEY,
      version: 4,
      migrate: (persistedState) => {
        const state = persistedState as Partial<PromptWorkspace>
        const builtInsByName = new Map(
          BUILT_IN_SEGMENTS.map((segment) => [segment.name, segment])
        )
        const selectedModelId = state.selectedModelId ?? DEFAULT_MODEL.id
        return {
          schemaVersion: 1 as const,
          content: state.content ?? INITIAL_WORKSPACE.content,
          commentPrefix: state.commentPrefix ?? "//",
          segmentLibrary: (state.segmentLibrary ?? BUILT_IN_SEGMENTS).map(
            (segment) => {
              const builtIn = builtInsByName.get(segment.name)
              return {
                ...segment,
                recommendedRole:
                  segment.recommendedRole ?? builtIn?.recommendedRole,
                requestSpecific:
                  segment.requestSpecific ?? builtIn?.requestSpecific,
              }
            }
          ),
          shortcuts: state.shortcuts ?? BUILT_IN_SHORTCUTS,
          variables: state.variables ?? INITIAL_WORKSPACE.variables,
          separator: state.separator
            ? (SEPARATOR_PRESETS[state.separator.id] ?? DEFAULT_SEPARATOR)
            : DEFAULT_SEPARATOR,
          selectedModelId,
          selectedProviderId:
            state.selectedProviderId ?? getModel(selectedModelId).providerId,
          lockedSegmentNames: state.lockedSegmentNames ?? [],
        }
      },
      partialize: (state) => ({
        schemaVersion: state.schemaVersion,
        content: state.content,
        commentPrefix: state.commentPrefix,
        segmentLibrary: state.segmentLibrary,
        shortcuts: state.shortcuts,
        variables: state.variables,
        separator: state.separator,
        selectedProviderId: state.selectedProviderId,
        selectedModelId: state.selectedModelId,
        lockedSegmentNames: state.lockedSegmentNames,
      }),
    }
  )
)
