import type { ProviderId, ProviderPreset, SegmentDefinition } from "./types"

export const PROVIDER_PRESETS: Record<ProviderId, ProviderPreset> = {
  openai: {
    id: "openai",
    label: "OpenAI",
    description: "Structured sections with reusable instructions before input.",
    recommendedSeparatorId: "markdown",
    documentationUrl:
      "https://developers.openai.com/api/docs/guides/prompt-caching#best-practices",
    segments: [
      {
        name: "instructions",
        label: "Instructions",
        role: "system",
        requestSpecific: false,
      },
      {
        name: "constraints",
        label: "Constraints",
        role: "system",
        requestSpecific: false,
      },
      {
        name: "examples",
        label: "Examples",
        role: "system",
        requestSpecific: false,
      },
      {
        name: "output_format",
        label: "Output format",
        role: "system",
        requestSpecific: false,
      },
      { name: "input", label: "Input", role: "user", requestSpecific: true },
    ],
  },
  anthropic: {
    id: "anthropic",
    label: "Anthropic",
    description: "Descriptive, consistently nested XML sections.",
    recommendedSeparatorId: "html",
    documentationUrl:
      "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/use-xml-tags",
    segments: [
      { name: "role", label: "Role", role: "system", requestSpecific: false },
      {
        name: "instructions",
        label: "Instructions",
        role: "system",
        requestSpecific: false,
      },
      {
        name: "examples",
        label: "Examples",
        role: "system",
        requestSpecific: false,
      },
      {
        name: "context",
        label: "Context",
        role: "user",
        requestSpecific: true,
      },
      { name: "input", label: "Input", role: "user", requestSpecific: true },
    ],
  },
  google: {
    id: "google",
    label: "Google",
    description: "System instructions with one consistent section format.",
    recommendedSeparatorId: "markdown",
    documentationUrl:
      "https://ai.google.dev/gemini-api/docs/prompting-strategies",
    segments: [
      {
        name: "system_instructions",
        label: "System instructions",
        role: "system",
        requestSpecific: false,
      },
      {
        name: "constraints",
        label: "Constraints",
        role: "system",
        requestSpecific: false,
      },
      {
        name: "examples",
        label: "Examples",
        role: "system",
        requestSpecific: false,
      },
      {
        name: "output_format",
        label: "Output format",
        role: "system",
        requestSpecific: false,
      },
      {
        name: "context",
        label: "Context",
        role: "user",
        requestSpecific: true,
      },
      { name: "task", label: "Task", role: "user", requestSpecific: true },
    ],
  },
}

export function getProviderPreset(providerId: ProviderId) {
  return PROVIDER_PRESETS[providerId]
}

export function configureSegmentLibraryForProvider(
  segmentLibrary: SegmentDefinition[],
  providerId: ProviderId
) {
  const preset = getProviderPreset(providerId)
  const existingByName = new Map(
    segmentLibrary.map((segment) => [segment.name, segment])
  )
  const recommended: SegmentDefinition[] = preset.segments.map((segment) => {
    const existing = existingByName.get(segment.name)
    return {
      id: existing?.id ?? `preset:${providerId}:${segment.name}`,
      name: segment.name,
      label: existing?.label ?? segment.label,
      origin: existing?.origin ?? "built-in",
      recommendedRole: segment.role,
      requestSpecific: segment.requestSpecific,
    }
  })
  const recommendedNames = new Set(recommended.map((segment) => segment.name))
  return [
    ...recommended,
    ...segmentLibrary.filter((segment) => !recommendedNames.has(segment.name)),
  ]
}
