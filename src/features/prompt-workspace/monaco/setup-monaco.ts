import { loader } from "@monaco-editor/react"
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js"
import "monaco-editor/esm/vs/editor/contrib/folding/browser/folding.js"
import "monaco-editor/esm/vs/editor/contrib/snippet/browser/snippetController2.js"
import "monaco-editor/esm/vs/editor/contrib/suggest/browser/suggestController.js"
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker"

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

export { monaco }
