import { describe, expect, it } from "vitest"

import { isSnakeCase, toSegmentName, validateVariableName } from "./validation"

describe("validation", () => {
  it("creates stable segment slugs", () => {
    expect(toSegmentName("Audience Profile")).toBe("audience_profile")
  })

  it("enforces Python variable rules", () => {
    expect(validateVariableName("birth_date")).toBeNull()
    expect(validateVariableName("2name")).toMatch(/Python identifier/)
    expect(validateVariableName("class")).toMatch(/keywords/)
    expect(validateVariableName("name", ["name"])).toMatch(/already exists/)
  })

  it("recognizes snake case as a convention", () => {
    expect(isSnakeCase("birth_date")).toBe(true)
    expect(isSnakeCase("birthDate")).toBe(false)
  })
})
