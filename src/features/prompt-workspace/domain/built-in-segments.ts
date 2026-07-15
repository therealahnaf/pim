import type { SegmentDefinition } from "./types"

const definitions = [
  ["role", "Role", "system", false],
  ["personality", "Personality", "system", false],
  ["example", "Example", "system", false],
  ["guardrails", "Guardrails", "system", false],
  ["main_task", "Main task", "user", true],
  ["sub_task", "Sub task", "user", true],
  ["tool_use", "Tool use", "system", false],
  ["output_schema", "Output schema", "system", false],
  ["skill_use", "Skill use", "system", false],
  ["pre_task", "Pre-task", "system", false],
  ["post_task", "Post-task", "system", false],
  ["sub_agent", "Sub-agent", "system", false],
] as const

export const BUILT_IN_SEGMENTS: SegmentDefinition[] = definitions.map(
  ([name, label, recommendedRole, requestSpecific]) => ({
    id: `built-in:${name}`,
    name,
    label,
    origin: "built-in",
    recommendedRole,
    requestSpecific,
  })
)
