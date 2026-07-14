import { create } from "zustand"
import { persist } from "zustand/middleware"

import { BUILT_IN_SEGMENTS } from "../domain/built-in-segments"
import { DEFAULT_MODEL } from "../domain/models"
import { parsePrompt } from "../domain/parser"
import { DEFAULT_SEPARATOR } from "../domain/separators"
import {
  insertSegmentAtLine,
  migrateSeparators,
  moveSegmentToLine,
  type TextTransaction,
} from "../domain/text-transactions"
import type {
  PromptVariable,
  PromptWorkspace,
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
  variables: DEFAULT_VARIABLES,
  separator: DEFAULT_SEPARATOR,
  selectedModelId: DEFAULT_MODEL.id,
}

function createId(prefix: string) {
  const suffix = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
  return `${prefix}:${suffix}`
}

function displayName(name: string) {
  return name
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

interface WorkspaceActions {
  setContent: (content: string) => void
  addSegment: (name: string, label: string) => void
  reconcileDiscoveredSegments: (names: string[]) => void
  addVariable: (name: string) => void
  setSelectedModel: (modelId: string) => void
  changeSeparator: (separator: SeparatorDefinition) => boolean
  insertSegment: (
    baseName: string,
    lineNumber: number,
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
          const existing = new Set(state.segmentLibrary.map((segment) => segment.name))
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
      addSegment: (name, label) =>
        set((state) => ({
          segmentLibrary: [
            ...state.segmentLibrary,
            { id: createId("segment"), name, label, origin: "custom" },
          ],
        })),
      reconcileDiscoveredSegments: (names) =>
        set((state) => {
          const existing = new Set(state.segmentLibrary.map((segment) => segment.name))
          const additions: SegmentDefinition[] = []

          for (const name of names) {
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

          return additions.length
            ? { segmentLibrary: [...state.segmentLibrary, ...additions] }
            : state
        }),
      addVariable: (name) =>
        set((state) => ({
          variables: [...state.variables, { id: createId("variable"), name }],
        })),
      setSelectedModel: (selectedModelId) => set({ selectedModelId }),
      changeSeparator: (separator) => {
        const state = get()
        const migrated = migrateSeparators(state.content, state.separator, separator)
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
          state.separator,
        )
        set({ content: transaction.content })
        return transaction
      },
      moveSegment: (sourceKey, targetLine) => {
        const state = get()
        const transaction = moveSegmentToLine(
          state.content,
          sourceKey,
          targetLine,
          state.separator,
        )
        if (transaction) set({ content: transaction.content })
        return transaction
      },
      replaceWorkspace: (workspace) => set(workspace),
      importPlainContent: (content) =>
        set((state) => {
          const parsed = parsePrompt(content, state.separator)
          const existing = new Set(state.segmentLibrary.map((segment) => segment.name))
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
      version: 1,
      partialize: (state) => ({
        schemaVersion: state.schemaVersion,
        content: state.content,
        segmentLibrary: state.segmentLibrary,
        variables: state.variables,
        separator: state.separator,
        selectedModelId: state.selectedModelId,
      }),
    },
  ),
)
