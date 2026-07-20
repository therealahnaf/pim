import { describe, expect, it } from "vitest"

import renderingSource from "../../../spec/fixtures/rendering.json?raw"
import {
  PimTemplateSyntaxError,
  PimVariableMismatchError,
  renderPromptString,
  type JsonValue,
} from "./agent-prompts"

interface RenderingError {
  type: "variable_mismatch" | "template_syntax"
  missing?: string[]
  extra?: string[]
  line?: number
  column?: number
}

interface RenderingCase {
  name: string
  source: string
  values: Record<string, JsonValue>
  expected?: string
  error?: RenderingError
}

const vectors = JSON.parse(renderingSource) as {
  spec: string
  cases: RenderingCase[]
}

describe(`PIM rendering conformance ${vectors.spec}`, () => {
  for (const vector of vectors.cases) {
    it(vector.name, () => {
      if (!vector.error) {
        expect(renderPromptString(vector.source, vector.values)).toBe(
          vector.expected
        )
        return
      }

      try {
        renderPromptString(vector.source, vector.values)
        throw new Error("Expected rendering to fail.")
      } catch (error) {
        if (vector.error.type === "variable_mismatch") {
          expect(error).toBeInstanceOf(PimVariableMismatchError)
          expect(error).toMatchObject({
            missing: vector.error.missing,
            extra: vector.error.extra,
          })
        } else {
          expect(error).toBeInstanceOf(PimTemplateSyntaxError)
          expect(error).toMatchObject({
            line: vector.error.line,
            column: vector.error.column,
          })
        }
      }
    })
  }
})
