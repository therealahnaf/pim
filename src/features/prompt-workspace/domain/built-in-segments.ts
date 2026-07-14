import type { SegmentDefinition } from "./types"

const definitions = [
  ["role", "Role"],
  ["personality", "Personality"],
  ["example", "Example"],
  ["guardrails", "Guardrails"],
  ["main_task", "Main task"],
  ["sub_task", "Sub task"],
  ["tool_use", "Tool use"],
  ["output_schema", "Output schema"],
  ["skill_use", "Skill use"],
  ["pre_task", "Pre-task"],
  ["post_task", "Post-task"],
  ["sub_agent", "Sub-agent"],
] as const

export const BUILT_IN_SEGMENTS: SegmentDefinition[] = definitions.map(
  ([name, label]) => ({
    id: `built-in:${name}`,
    name,
    label,
    origin: "built-in",
  }),
)
