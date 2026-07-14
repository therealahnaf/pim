import { loader } from "@monaco-editor/react"
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js"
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
