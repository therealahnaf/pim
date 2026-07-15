interface ContextUsageProps {
  tokenCount: number
  cacheFriendlyTokenCount: number
  contextWindow: number
  isCounting: boolean
  isTokenEstimate: boolean
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value)
}

export function ContextUsage({
  tokenCount,
  cacheFriendlyTokenCount,
  contextWindow,
  isCounting,
  isTokenEstimate,
}: ContextUsageProps) {
  const used = Math.min(tokenCount, contextWindow)
  const cacheFriendly = Math.min(cacheFriendlyTokenCount, used)
  const requestSpecific = Math.max(used - cacheFriendly, 0)
  const usedPercentage = Math.min((used / contextWindow) * 100, 100)
  const cachePercentage = (cacheFriendly / contextWindow) * 100
  const requestPercentage = (requestSpecific / contextWindow) * 100
  const remaining = Math.max(contextWindow - tokenCount, 0)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span>Available context</span>
        <span className="text-muted-foreground tabular-nums">
          {formatNumber(tokenCount)} / {formatNumber(contextWindow)}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${usedPercentage.toFixed(1)}% context used; ${formatNumber(cacheFriendly)} cache-friendly tokens`}
        aria-valuemin={0}
        aria-valuemax={contextWindow}
        aria-valuenow={used}
        className="flex h-1.5 w-full overflow-hidden bg-muted"
      >
        <span
          data-testid="cache-friendly-context"
          className="h-full shrink-0 transition-[width]"
          style={{
            width: `${cachePercentage}%`,
            minWidth: cacheFriendly > 0 ? 2 : 0,
            background: "var(--cache-friendly)",
          }}
        />
        <span
          data-testid="request-context"
          className="h-full shrink-0 bg-primary transition-[width]"
          style={{
            width: `${requestPercentage}%`,
            minWidth: requestSpecific > 0 ? 2 : 0,
          }}
        />
      </div>
      <div className="flex items-start justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <span
            className="size-1.5 shrink-0 rounded-full"
            style={{ background: "var(--cache-friendly)" }}
            aria-hidden="true"
          />
          {formatNumber(cacheFriendly)} cache-friendly tokens
          {isTokenEstimate ? " estimate" : ""}
        </span>
        <span className="shrink-0 text-right tabular-nums">
          {isCounting
            ? "Counting…"
            : `${formatNumber(remaining)} remaining · ${usedPercentage.toFixed(2)}% used${isTokenEstimate ? " estimate" : ""}`}
        </span>
      </div>
    </div>
  )
}
