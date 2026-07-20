import Ajv2020 from "ajv/dist/2020"
import { parse } from "yaml"
import { describe, expect, it } from "vitest"

import exampleConfig from "../../../examples/customer-support/pim.yaml?raw"
import schemaSource from "../../../schemas/pim.schema.json?raw"

const ajv = new Ajv2020({ allErrors: true, strict: true })
const validate = ajv.compile(JSON.parse(schemaSource))

describe("PIM JSON Schema", () => {
  it("accepts the committed customer-support example", () => {
    expect(validate(parse(exampleConfig))).toBe(true)
    expect(validate.errors).toBeNull()
  })

  it("rejects unknown root fields and escaping prompt paths", () => {
    const unknownField = parse(`
spec: pim/v0.1
agents:
  main: main.pim
future: true
`)
    const escapingPath = parse(`
spec: pim/v0.1
agents:
  support: ../support.pim
`)

    expect(validate(unknownField)).toBe(false)
    expect(validate(escapingPath)).toBe(false)
  })

  it("rejects editor authoring fields from the portable manifest", () => {
    const config = parse(`
spec: pim/v0.1
agents:
  main: main.pim
segments:
  request:
    label: Request
    content: Content belongs in a prompt file.
`)

    expect(validate(config)).toBe(false)
    expect(validate.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ keyword: "additionalProperties" }),
      ])
    )
  })
})
