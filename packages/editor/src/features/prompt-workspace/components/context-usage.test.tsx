import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ContextUsage } from "./context-usage"

describe("ContextUsage", () => {
  it("shows cache-friendly and request-specific tokens in one context bar", () => {
    render(
      <ContextUsage
        tokenCount={100}
        cacheFriendlyTokenCount={60}
        contextWindow={1_000}
        isCounting={false}
        isTokenEstimate={false}
      />
    )

    expect(
      screen.getByText(/60 (?:cached|cache-friendly) tokens/)
    ).toBeInTheDocument()
    expect(
      screen.getByRole("progressbar", {
        name: /10\.0% context used; 60 (?:cached|cache-friendly) tokens/,
      })
    ).toBeInTheDocument()
    expect(screen.getByTestId("cache-friendly-context")).toHaveStyle({
      width: "6%",
    })
    expect(screen.getByTestId("request-context")).toHaveStyle({
      width: "4%",
    })
  })

  it("labels fallback token counts as estimates", () => {
    render(
      <ContextUsage
        tokenCount={100}
        cacheFriendlyTokenCount={60}
        contextWindow={1_000}
        isCounting={false}
        isTokenEstimate
      />
    )

    expect(
      screen.getByText(/60 (?:cached|cache-friendly) tokens estimate/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/900 remaining .* 10\.00% used estimate/)
    ).toBeVisible()
  })
})
