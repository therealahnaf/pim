import { useEffect, useMemo, useRef, useState } from "react"

import type { ModelDefinition } from "../domain/types"

interface TokenResponse {
  requestId: number
  counts: Record<string, number>
}

export function useTokenCounts(
  contents: Record<string, string>,
  model: ModelDefinition
) {
  const workerRef = useRef<Worker | null>(null)
  const requestIdRef = useRef(0)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [isCounting, setIsCounting] = useState(true)
  const serializedContents = useMemo(() => JSON.stringify(contents), [contents])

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
      setCounts(event.data.counts)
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
        contents: Object.entries(contents),
        encoding: model.encoding,
        mode: model.tokenCountMode,
      })
    }, 120)

    return () => window.clearTimeout(timer)
  }, [contents, model.encoding, model.tokenCountMode, serializedContents])

  return {
    counts,
    isCounting,
    isEstimate: model.tokenCountMode === "estimate",
  }
}
