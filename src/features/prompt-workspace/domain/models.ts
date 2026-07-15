import type { ModelDefinition } from "./types"

export const MODEL_REGISTRY: ModelDefinition[] = [
  {
    id: "gpt-4.1",
    label: "GPT-4.1",
    providerId: "openai",
    contextWindow: 1_047_576,
    encoding: "o200k_base",
    tokenCountMode: "local-tokenizer",
  },
  {
    id: "gpt-4.1-mini",
    label: "GPT-4.1 mini",
    providerId: "openai",
    contextWindow: 1_047_576,
    encoding: "o200k_base",
    tokenCountMode: "local-tokenizer",
  },
  {
    id: "gpt-4.1-nano",
    label: "GPT-4.1 nano",
    providerId: "openai",
    contextWindow: 1_047_576,
    encoding: "o200k_base",
    tokenCountMode: "local-tokenizer",
  },
  {
    id: "claude-sonnet-4-6",
    label: "Claude Sonnet 4.6",
    providerId: "anthropic",
    contextWindow: 1_000_000,
    encoding: "o200k_base",
    tokenCountMode: "estimate",
  },
  {
    id: "gemini-2.5-flash",
    label: "Gemini 2.5 Flash",
    providerId: "google",
    contextWindow: 1_048_576,
    encoding: "o200k_base",
    tokenCountMode: "estimate",
  },
]

export const DEFAULT_MODEL = MODEL_REGISTRY[2]

export function getModel(modelId: string) {
  return MODEL_REGISTRY.find((model) => model.id === modelId) ?? DEFAULT_MODEL
}

export function getModelsForProvider(
  providerId: ModelDefinition["providerId"]
) {
  return MODEL_REGISTRY.filter((model) => model.providerId === providerId)
}
