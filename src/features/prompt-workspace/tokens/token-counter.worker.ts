/// <reference lib="webworker" />

import { getEncoding } from "js-tiktoken"

interface TokenRequest {
  requestId: number
  contents: Array<[string, string]>
  encoding: "o200k_base"
  mode: "local-tokenizer" | "estimate"
}

interface TokenResponse {
  requestId: number
  counts: Record<string, number>
}

let encoder: ReturnType<typeof getEncoding> | null = null

function estimateTokens(content: string) {
  return content ? Math.max(1, Math.ceil(Array.from(content).length / 4)) : 0
}

self.onmessage = (event: MessageEvent<TokenRequest>) => {
  if (event.data.mode === "local-tokenizer") {
    encoder ??= getEncoding(event.data.encoding)
  }
  const counts = Object.fromEntries(
    event.data.contents.map(([key, content]) => [
      key,
      event.data.mode === "local-tokenizer"
        ? encoder!.encode(content).length
        : estimateTokens(content),
    ])
  )
  const response: TokenResponse = { requestId: event.data.requestId, counts }
  self.postMessage(response)
}

export {}
