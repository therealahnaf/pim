import Ajv2020 from "ajv/dist/2020"
import { parse } from "yaml"
import { describe, expect, it } from "vitest"

import manifestSource from "../../../spec/fixtures/manifest.json?raw"
import schemaSource from "../../../schemas/pim.schema.json?raw"
import { parsePimConfig, validatePimMappedTargets } from "./pim-config"

interface ConformanceCase {
  path: string
  schemaValid: boolean
  semanticValid: boolean
  diagnosticCodes?: string[]
}

interface ConformanceManifest {
  spec: string
  cases: ConformanceCase[]
}

const manifest = JSON.parse(manifestSource) as ConformanceManifest
const fixtureSources = import.meta.glob("../../../spec/fixtures/**/pim.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>
const fixtureFiles = Object.keys(
  import.meta.glob("../../../spec/fixtures/**/*", {
    query: "?raw",
    import: "default",
    eager: true,
  })
)
const ajv = new Ajv2020({ allErrors: true, strict: true })
const validateSchema = ajv.compile(JSON.parse(schemaSource))

function fixtureSource(path: string) {
  const entry = Object.entries(fixtureSources).find(([key]) =>
    key.replaceAll("\\", "/").endsWith(`/spec/fixtures/${path}`)
  )
  if (!entry) throw new Error(`Missing conformance fixture: ${path}`)
  return entry[1]
}

function mappedTargetDiagnostics(
  path: string,
  config: Parameters<typeof validatePimMappedTargets>[0]
) {
  const directory = path.slice(0, path.lastIndexOf("/") + 1)
  const available = fixtureFiles.flatMap((key) => {
    const normalized = key.replaceAll("\\", "/")
    const marker = `/spec/fixtures/${directory}`
    const markerIndex = normalized.indexOf(marker)
    return markerIndex === -1
      ? []
      : [normalized.slice(markerIndex + marker.length)]
  })
  return validatePimMappedTargets(config, available)
}

describe(`PIM conformance manifest ${manifest.spec}`, () => {
  for (const fixture of manifest.cases) {
    it(fixture.path, () => {
      const source = fixtureSource(fixture.path)
      expect(validateSchema(parse(source))).toBe(fixture.schemaValid)

      const semantic = parsePimConfig(source)
      const targetDiagnostics = semantic.ok
        ? mappedTargetDiagnostics(fixture.path, semantic.config)
        : []
      expect(semantic.ok && targetDiagnostics.length === 0).toBe(
        fixture.semanticValid
      )
      const codes = [
        ...semantic.diagnostics.map((diagnostic) => diagnostic.code),
        ...targetDiagnostics.map((diagnostic) => diagnostic.code),
      ]
      for (const code of fixture.diagnosticCodes ?? []) {
        expect(codes).toContain(code)
      }
    })
  }
})
