/// <reference lib="webworker" />

import { getEncoding } from "js-tiktoken"

interface TokenRequest {
  requestId: number
  content: string
  encoding: "o200k_base"
}

interface TokenResponse {
  requestId: number
  count: number
}

let encoder: ReturnType<typeof getEncoding> | null = null

self.onmessage = (event: MessageEvent<TokenRequest>) => {
  encoder ??= getEncoding(event.data.encoding)
  const response: TokenResponse = {
    requestId: event.data.requestId,
    count: encoder.encode(event.data.content).length,
  }
  self.postMessage(response)
}

export {}
