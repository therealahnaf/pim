export type PimVariable = {
  description?: string
  required: boolean
  requestSpecific: boolean
  default?: string | number | boolean | null
}

export type PimCompilerTarget =
  | { format: "markdown"; headingLevel: number }
  | { format: "xml" }
  | { format: "plain" }

export interface PimAuthoringConfig {
  source: { commentPrefix: string }
  variables: Record<string, PimVariable>
  compiler: {
    defaultTarget: string
    targets: Record<string, PimCompilerTarget>
  }
  policies: {
    undeclaredVariables: "off" | "warning" | "error"
    unusedVariables: "off" | "warning" | "error"
  }
}

export function createDefaultPimAuthoringConfig(): PimAuthoringConfig {
  return {
    source: { commentPrefix: "//" },
    variables: {},
    compiler: {
      defaultTarget: "markdown",
      targets: {
        markdown: { format: "markdown", headingLevel: 2 },
        xml: { format: "xml" },
        plain: { format: "plain" },
      },
    },
    policies: {
      undeclaredVariables: "error",
      unusedVariables: "warning",
    },
  }
}
