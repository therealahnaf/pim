import { isMap, parseDocument, stringify } from "yaml"
import { z } from "zod"

export const PIM_SPEC_VERSION = "pim/v0.1" as const
export const PIM_CONFIG_FILE = "pim.yaml" as const
export const PIM_PROMPT_EXTENSION = ".pim" as const

const PIM_NAME_PATTERN = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/

const promptPathSchema = z
  .string()
  .min(1)
  .refine(
    isSafeRelativePimPath,
    "Use a safe relative path inside the workspace."
  )
  .refine(
    (path) => path.endsWith(PIM_PROMPT_EXTENSION),
    `Prompt mappings must target ${PIM_PROMPT_EXTENSION} files.`
  )

const configSchema = z
  .object({
    spec: z.literal(PIM_SPEC_VERSION),
    agents: z
      .record(z.string().regex(PIM_NAME_PATTERN), promptPathSchema)
      .refine((agents) => Object.keys(agents).length > 0, {
        message: "agents must contain at least one mapping.",
      }),
  })
  .strict()

export type PimConfig = z.infer<typeof configSchema>
export type PimMappingKind = "agents"

export interface PimConfigDiagnostic {
  code: "invalid-yaml" | "invalid-config" | "missing-target" | "unknown-field"
  severity: "error"
  path: string
  message: string
}

export type ParsePimConfigResult =
  | {
      ok: true
      config: PimConfig
      diagnostics: []
    }
  | {
      ok: false
      diagnostics: PimConfigDiagnostic[]
    }

export interface ResolvedPimMapping {
  kind: PimMappingKind
  name: string
  configuredPath: string
  workspacePath: string
}

function diagnosticPath(path: PropertyKey[]) {
  if (!path.length) return "$"
  return path.reduce<string>((result, part) => {
    if (typeof part === "number") return `${result}[${part}]`
    return result === "$" ? `$.${String(part)}` : `${result}.${String(part)}`
  }, "$")
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function isSafeRelativePimPath(path: string) {
  if (!path || path.includes("\\") || path.startsWith("/")) return false
  if (/^[A-Za-z]:/.test(path) || path.includes("\0")) return false
  return path
    .split("/")
    .every((part) => part !== "" && part !== "." && part !== "..")
}

export function isValidPimName(name: string) {
  return PIM_NAME_PATTERN.test(name)
}

export function parsePimConfig(source: string): ParsePimConfigResult {
  const document = parseDocument(source, {
    merge: false,
    uniqueKeys: true,
  })

  if (document.errors.length) {
    return {
      ok: false,
      diagnostics: document.errors.map((error) => ({
        code: "invalid-yaml",
        severity: "error",
        path: "$",
        message: error.message,
      })),
    }
  }

  if (!isMap(document.contents)) {
    return {
      ok: false,
      diagnostics: [
        {
          code: "invalid-config",
          severity: "error",
          path: "$",
          message: "pim.yaml must contain a YAML mapping.",
        },
      ],
    }
  }

  let value: unknown
  try {
    value = document.toJS({ maxAliasCount: 100 })
  } catch (error) {
    return {
      ok: false,
      diagnostics: [
        {
          code: "invalid-yaml",
          severity: "error",
          path: "$",
          message:
            error instanceof Error ? error.message : "Unable to read pim.yaml.",
        },
      ],
    }
  }

  if (isRecord(value)) {
    const unknown = Object.keys(value).filter(
      (key) => key !== "spec" && key !== "agents"
    )
    if (unknown.length) {
      return {
        ok: false,
        diagnostics: unknown.sort().map((key) => ({
          code: "unknown-field",
          severity: "error",
          path: `$.${key}`,
          message: `Unknown PIM field "${key}" is not allowed.`,
        })),
      }
    }
  }

  const parsed = configSchema.safeParse(value)
  if (!parsed.success) {
    return {
      ok: false,
      diagnostics: parsed.error.issues.map<PimConfigDiagnostic>((issue) => ({
        code: "invalid-config",
        severity: "error",
        path: diagnosticPath(issue.path),
        message: issue.message,
      })),
    }
  }

  return { ok: true, config: parsed.data, diagnostics: [] }
}

export function createDefaultPimConfig(): PimConfig {
  return {
    spec: PIM_SPEC_VERSION,
    agents: { main: `main${PIM_PROMPT_EXTENSION}` },
  }
}

export function serializePimConfig(config: PimConfig) {
  return stringify(config, {
    indent: 2,
    lineWidth: 0,
    sortMapEntries: false,
  })
}

export function resolvePimMapping(
  config: PimConfig,
  kind: PimMappingKind,
  name: string
): ResolvedPimMapping | null {
  const configuredPath = config[kind][name]
  if (!configuredPath || !isSafeRelativePimPath(configuredPath)) return null
  return {
    kind,
    name,
    configuredPath,
    workspacePath: configuredPath,
  }
}

export function findPimMappingsForPath(
  config: PimConfig,
  workspacePath: string
) {
  return Object.keys(config.agents)
    .map((name) => resolvePimMapping(config, "agents", name))
    .filter(
      (mapping): mapping is ResolvedPimMapping =>
        mapping !== null && mapping.workspacePath === workspacePath
    )
}

export function validatePimMappedTargets(
  config: PimConfig,
  workspacePaths: Iterable<string>
) {
  const available = new Set(workspacePaths)
  return Object.entries(config.agents)
    .filter(([, path]) => !available.has(path))
    .map<PimConfigDiagnostic>(([name, path]) => ({
      code: "missing-target",
      severity: "error",
      path: `$.agents.${name}`,
      message: `Mapped prompt file does not exist: ${path}`,
    }))
}
