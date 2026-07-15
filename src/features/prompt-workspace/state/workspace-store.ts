import { create } from "zustand"
import { persist } from "zustand/middleware"

import { BUILT_IN_SEGMENTS } from "../domain/built-in-segments"
import { BUILT_IN_SHORTCUTS } from "../domain/built-in-shortcuts"
import { DEFAULT_MODEL, getModel, getModelsForProvider } from "../domain/models"
import { parsePrompt } from "../domain/parser"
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
  segmentLibrary: BUILT_IN_SEGMENTS,
  shortcuts: BUILT_IN_SHORTCUTS,
  variables: DEFAULT_VARIABLES,
  separator: DEFAULT_SEPARATOR,
  selectedProviderId: DEFAULT_MODEL.providerId,
  selectedModelId: DEFAULT_MODEL.id,
  lockedSegmentNames: [],
}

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

interface WorkspaceActions {
  setContent: (content: string) => void
  addSegment: (name: string, label: string, requestSpecific: boolean) => void
  addShortcut: (text: string) => void
  addVariable: (name: string) => void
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
}

export type WorkspaceStore = PromptWorkspace & WorkspaceActions

export const useWorkspaceStore = create<WorkspaceStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_WORKSPACE,
      setContent: (content) =>
        set((state) => {
          const parsed = parsePrompt(content, state.separator)
          const existing = new Set(
            state.segmentLibrary.map((segment) => segment.name)
          )
          const additions: SegmentDefinition[] = []

          for (const name of parsed.discoveredNames) {
            if (existing.has(name)) continue
            const automaticBase = name.match(/^(.*)_\d+$/)?.[1]
            if (automaticBase && existing.has(automaticBase)) continue
            existing.add(name)
            additions.push({
              id: createId("document-segment"),
              name,
              label: displayName(name),
              origin: "document",
            })
          }

          return {
            content,
            segmentLibrary: additions.length
              ? [...state.segmentLibrary, ...additions]
              : state.segmentLibrary,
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
      addShortcut: (text) =>
        set((state) => ({
          shortcuts: [
            ...state.shortcuts,
            { id: createId("shortcut"), text: text.trim(), origin: "custom" },
          ],
        })),
      addVariable: (name) =>
        set((state) => ({
          variables: [...state.variables, { id: createId("variable"), name }],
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
          const existing = new Set(
            state.segmentLibrary.map((segment) => segment.name)
          )
          const additions = parsed.discoveredNames
            .filter((name) => !existing.has(name))
            .map<SegmentDefinition>((name) => ({
              id: createId("document-segment"),
              name,
              label: displayName(name),
              origin: "document",
            }))
          return {
            content,
            segmentLibrary: [...state.segmentLibrary, ...additions],
          }
        }),
    }),
    {
      name: "prompt-editor-workspace-v1",
      version: 3,
      migrate: (persistedState) => {
        const state = persistedState as Partial<PromptWorkspace>
        const builtInsByName = new Map(
          BUILT_IN_SEGMENTS.map((segment) => [segment.name, segment])
        )
        const selectedModelId = state.selectedModelId ?? DEFAULT_MODEL.id
        return {
          schemaVersion: 1 as const,
          content: state.content ?? INITIAL_WORKSPACE.content,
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
