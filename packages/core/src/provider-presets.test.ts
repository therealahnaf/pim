import { describe, expect, it } from "vitest"

import { BUILT_IN_SEGMENTS } from "./built-in-segments"
import {
  configureSegmentLibraryForProvider,
  getProviderPreset,
} from "./provider-presets"

describe("provider presets", () => {
  it("orders recommendations and preserves existing definitions", () => {
    const existingRole = BUILT_IN_SEGMENTS.find(
      (segment) => segment.name === "role"
    )!
    const configured = configureSegmentLibraryForProvider(
      BUILT_IN_SEGMENTS,
      "anthropic"
    )

    expect(configured[0]?.name).toBe("role")
    expect(configured[0]?.id).toBe(existingRole.id)
    expect(
      configured.find((segment) => segment.name === "input")
    ).toMatchObject({ recommendedRole: "user", requestSpecific: true })
    expect(getProviderPreset("anthropic").recommendedSeparatorId).toBe("html")
  })
})
