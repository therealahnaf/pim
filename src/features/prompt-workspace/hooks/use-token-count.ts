import { useEffect, useRef, useState } from "react"

import type { ModelDefinition } from "../domain/types"

interface TokenResponse {
  requestId: number
  count: number
}

export function useTokenCount(content: string, model: ModelDefinition) {
  const workerRef = useRef<Worker | null>(null)
  const requestIdRef = useRef(0)
  const [count, setCount] = useState(0)
  const [isCounting, setIsCounting] = useState(true)

  useEffect(() => {
    const worker = new Worker(
      new URL("../tokens/token-counter.worker.ts", import.meta.url),
      {
        type: "module",
      }
    )
    workerRef.current = worker
    worker.onmessage = (event: MessageEvent<TokenResponse>) => {
      if (event.data.requestId !== requestIdRef.current) return
      setCount(event.data.count)
      setIsCounting(false)
    }

    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  useEffect(() => {
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    const timer = window.setTimeout(() => {
      setIsCounting(true)
      workerRef.current?.postMessage({
        requestId,
        content,
        encoding: model.encoding,
      })
    }, 120)

    return () => window.clearTimeout(timer)
  }, [content, model.encoding])

  return { count, isCounting }
}
