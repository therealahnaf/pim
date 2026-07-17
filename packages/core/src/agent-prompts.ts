import {
  PIM_AGENT_DIRECTORY,
  PIM_PROMPT_EXTENSION,
  type PimConfig,
  type PimVariable,
} from "./pim-config"

const AGENT_ID_PART = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/
const VARIABLE_REFERENCE = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g

function joinPortablePath(...parts: string[]) {
  return parts
    .flatMap((part) => part.split("/"))
    .filter((part) => Boolean(part) && part !== ".")
    .join("/")
}

export function isValidAgentId(agentId: string) {
  const parts = agentId.split("/")
  return parts.length > 0 && parts.every((part) => AGENT_ID_PART.test(part))
}

export function resolveAgentPromptPath(config: PimConfig, agentId: string) {
  const alias = config.agents[agentId]
  if (alias) return joinPortablePath(config.workspace.promptDirectory, alias)
  if (!isValidAgentId(agentId)) return null
  return joinPortablePath(
    config.workspace.promptDirectory,
    PIM_AGENT_DIRECTORY,
    `${agentId}${PIM_PROMPT_EXTENSION}`
  )
}

export function agentIdFromPromptPath(
  config: PimConfig,
  workspacePath: string
) {
  const agentPrefix = `${joinPortablePath(
    config.workspace.promptDirectory,
    PIM_AGENT_DIRECTORY
  )}/`
  if (
    !workspacePath.startsWith(agentPrefix) ||
    !workspacePath.endsWith(PIM_PROMPT_EXTENSION)
  ) {
    return null
  }
  const agentId = workspacePath.slice(
    agentPrefix.length,
    -PIM_PROMPT_EXTENSION.length
  )
  return isValidAgentId(agentId) ? agentId : null
}

export interface DiscoveredAgentPrompt {
  id: string
  path: string
  aliases: string[]
}

export function discoverAgentPrompts(
  config: PimConfig,
  workspacePaths: string[]
) {
  const aliasesByPath = new Map<string, string[]>()
  for (const [alias, configuredPath] of Object.entries(config.agents)) {
    const path = joinPortablePath(
      config.workspace.promptDirectory,
      configuredPath
    )
    aliasesByPath.set(path, [...(aliasesByPath.get(path) ?? []), alias])
  }

  return workspacePaths.flatMap<DiscoveredAgentPrompt>((path) => {
    const id = agentIdFromPromptPath(config, path)
    return id ? [{ id, path, aliases: aliasesByPath.get(path) ?? [] }] : []
  })
}

export function referencedPromptVariables(source: string) {
  return Array.from(
    new Set(
      Array.from(source.matchAll(VARIABLE_REFERENCE), (match) => match[1])
    )
  )
}

export interface RenderPromptResult {
  ok: boolean
  text: string
  missing: string[]
  undeclared: string[]
}

export function renderPromptString(
  source: string,
  definitions: Record<string, PimVariable>,
  values: Record<string, string | number | boolean | null | undefined>
): RenderPromptResult {
  const missing = new Set<string>()
  const undeclared = new Set<string>()
  const text = source.replace(
    VARIABLE_REFERENCE,
    (reference: string, name: string) => {
      const definition = definitions[name]
      if (!definition) {
        undeclared.add(name)
        return reference
      }
      const value = values[name] ?? definition.default
      if (value === undefined) {
        if (definition.required) missing.add(name)
        return ""
      }
      return String(value)
    }
  )

  return {
    ok: missing.size === 0 && undeclared.size === 0,
    text,
    missing: [...missing],
    undeclared: [...undeclared],
  }
}
