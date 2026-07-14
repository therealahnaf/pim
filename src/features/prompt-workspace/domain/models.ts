import type { ModelDefinition } from "./types"

export const MODEL_REGISTRY: ModelDefinition[] = [
  {
    id: "gpt-4.1",
    label: "GPT-4.1",
    contextWindow: 1_047_576,
    encoding: "o200k_base",
  },
  {
    id: "gpt-4.1-mini",
    label: "GPT-4.1 mini",
    contextWindow: 1_047_576,
    encoding: "o200k_base",
  },
  {
    id: "gpt-4.1-nano",
    label: "GPT-4.1 nano",
    contextWindow: 1_047_576,
    encoding: "o200k_base",
  },
]

export const DEFAULT_MODEL = MODEL_REGISTRY[2]

export function getModel(modelId: string) {
  return MODEL_REGISTRY.find((model) => model.id === modelId) ?? DEFAULT_MODEL
}
