import { loader } from "@monaco-editor/react"
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js"
import "monaco-editor/esm/vs/base/browser/ui/codicons/codicon/codicon.css"
import "monaco-editor/esm/vs/base/browser/ui/codicons/codicon/codicon-modifiers.css"
import "monaco-editor/esm/vs/editor/contrib/find/browser/findController.js"
import "monaco-editor/esm/vs/editor/contrib/folding/browser/folding.js"
import "monaco-editor/esm/vs/editor/contrib/inlineCompletions/browser/inlineCompletions.contribution.js"
import "monaco-editor/esm/vs/editor/contrib/linesOperations/browser/linesOperations.js"
import "monaco-editor/esm/vs/editor/contrib/snippet/browser/snippetController2.js"
import "monaco-editor/esm/vs/editor/contrib/suggest/browser/suggestController.js"
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker"

import {
  PROMPT_EDITOR_THEME_NAMES,
  registerPromptEditorThemes,
} from "./prompt-editor-theme"

interface MonacoEnvironmentConfig {
  getWorker: () => Worker
}

const environment = globalThis as typeof globalThis & {
  MonacoEnvironment?: MonacoEnvironmentConfig
}

environment.MonacoEnvironment = {
  getWorker: () => new EditorWorker(),
}

loader.config({ monaco: monaco as typeof import("monaco-editor") })
registerPromptEditorThemes(monaco)

export { monaco, PROMPT_EDITOR_THEME_NAMES }
