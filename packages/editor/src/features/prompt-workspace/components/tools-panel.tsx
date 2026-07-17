import { memo, useCallback, useState } from "react"
import { ExternalLink, Plus, X } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@pim/editor/components/ui/badge"
import { Button } from "@pim/editor/components/ui/button"
import { Input } from "@pim/editor/components/ui/input"
import { Label } from "@pim/editor/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@pim/editor/components/ui/select"
import { Separator } from "@pim/editor/components/ui/separator"

import { getModelsForProvider } from "@pim/core"
import { getProviderPreset, PROVIDER_PRESETS } from "@pim/core"
import { SEPARATOR_PRESETS } from "@pim/core"
import type {
  ModelDefinition,
  ProviderId,
  PromptVariable,
  SeparatorDefinition,
} from "@pim/core"
import { isSnakeCase, validateVariableName } from "@pim/core"
import { ContextUsage } from "./context-usage"
import type { PromptIssue } from "@pim/core"
import { IssuesPanel } from "./issues-panel"

interface ToolsPanelProps {
  idPrefix: string
  model: ModelDefinition
  providerId: ProviderId
  tokenCount: number
  cacheFriendlyTokenCount: number
  isCounting: boolean
  isTokenEstimate: boolean
  variables: PromptVariable[]
  separator: SeparatorDefinition
  issues: PromptIssue[]
  onModelChange: (modelId: string) => void
  onProviderChange: (providerId: ProviderId) => void
  onAddVariable: (name: string) => void
  onRemoveVariable: (id: string) => void
  onSeparatorChange: (separator: SeparatorDefinition) => boolean
  onCopyFixRequest: (issues: PromptIssue[]) => void
  isPimSource?: boolean
  compilerTargets?: Array<{
    id: string
    format: "markdown" | "xml" | "plain"
  }>
  selectedCompilerTarget?: string
  onCompilerTargetChange?: (target: string) => void
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value)
}

export const ToolsPanel = memo(function ToolsPanel({
  idPrefix,
  model,
  providerId,
  tokenCount,
  cacheFriendlyTokenCount,
  isCounting,
  isTokenEstimate,
  variables,
  separator,
  issues,
  onModelChange,
  onProviderChange,
  onAddVariable,
  onRemoveVariable,
  onSeparatorChange,
  onCopyFixRequest,
  isPimSource = false,
  compilerTargets = [],
  selectedCompilerTarget,
  onCompilerTargetChange,
}: ToolsPanelProps) {
  const [isAddingVariable, setIsAddingVariable] = useState(false)
  const [variableName, setVariableName] = useState("")
  const [variableError, setVariableError] = useState<string | null>(null)
  const providerPreset = getProviderPreset(providerId)
  const providerModels = getModelsForProvider(providerId)

  const commitVariable = useCallback(() => {
    const error = validateVariableName(
      variableName,
      variables.map((variable) => variable.name)
    )
    if (error) {
      setVariableError(error)
      return
    }
    onAddVariable(variableName)
    setVariableName("")
    setVariableError(null)
    setIsAddingVariable(false)
  }, [onAddVariable, variableName, variables])

  return (
    <section
      className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground"
      aria-labelledby={`${idPrefix}-tools-title`}
    >
      <div className="flex h-12 shrink-0 items-center border-b border-sidebar-border px-3">
        <div>
          <h2 id={`${idPrefix}-tools-title`} className="text-sm font-medium">
            Tools
          </h2>
          <p className="text-[11px] text-muted-foreground">
            Model and prompt syntax
          </p>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-provider`}>Provider preset</Label>
          <Select
            value={providerId}
            onValueChange={(value) =>
              value && onProviderChange(value as ProviderId)
            }
          >
            <SelectTrigger id={`${idPrefix}-provider`} className="w-full">
              <SelectValue>{providerPreset.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.values(PROVIDER_PRESETS).map((preset) => (
                <SelectItem key={preset.id} value={preset.id}>
                  {preset.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <a
            href={providerPreset.documentationUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[10px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Official guidance <ExternalLink className="size-2.5" />
          </a>
        </div>

        <Separator />

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-model`}>Model</Label>
          <Select
            value={model.id}
            onValueChange={(value) => value && onModelChange(value)}
          >
            <SelectTrigger id={`${idPrefix}-model`} className="w-full">
              <SelectValue>{model.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {providerModels.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-[11px] text-muted-foreground">
            {formatNumber(model.contextWindow)} token context
          </p>
        </div>

        <ContextUsage
          tokenCount={tokenCount}
          cacheFriendlyTokenCount={cacheFriendlyTokenCount}
          contextWindow={model.contextWindow}
          isCounting={isCounting}
          isTokenEstimate={isTokenEstimate}
        />

        {isPimSource &&
          compilerTargets.length > 0 &&
          selectedCompilerTarget &&
          onCompilerTargetChange && (
            <>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor={`${idPrefix}-compiler-target`}>
                  Compile target
                </Label>
                <Select
                  value={selectedCompilerTarget}
                  onValueChange={(value) =>
                    value && onCompilerTargetChange(value)
                  }
                >
                  <SelectTrigger
                    id={`${idPrefix}-compiler-target`}
                    className="w-full"
                  >
                    <SelectValue>{selectedCompilerTarget}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {compilerTargets.map((target) => (
                      <SelectItem key={target.id} value={target.id}>
                        {target.id} · {target.format.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

        <Separator />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Variables</Label>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Add variable"
              onClick={() => setIsAddingVariable(true)}
            >
              <Plus />
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {variables.map((variable) => (
              <Badge
                key={variable.id}
                variant="secondary"
                className="gap-1 pr-0.5 font-mono font-normal"
              >
                {variable.name}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="size-4 rounded-sm text-muted-foreground hover:text-foreground"
                  aria-label={`Remove ${variable.name} variable`}
                  title={`Remove ${variable.name}`}
                  onClick={() => onRemoveVariable(variable.id)}
                >
                  <X className="size-2.5" />
                </Button>
              </Badge>
            ))}
          </div>

          {isAddingVariable && (
            <div className="space-y-1.5 border bg-background p-2">
              <div className="flex gap-1">
                <Input
                  autoFocus
                  value={variableName}
                  aria-label="Variable name"
                  aria-invalid={Boolean(variableError)}
                  placeholder="variable_name"
                  className="h-7 min-w-0 flex-1 font-mono"
                  onChange={(event) => {
                    setVariableName(event.target.value)
                    setVariableError(null)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") commitVariable()
                    if (event.key === "Escape") setIsAddingVariable(false)
                  }}
                />
                <Button type="button" size="sm" onClick={commitVariable}>
                  Add
                </Button>
              </div>
              {variableError && (
                <p className="text-[10px] text-destructive">{variableError}</p>
              )}
              {variableName && !variableError && !isSnakeCase(variableName) && (
                <p className="text-[10px] text-muted-foreground">
                  Python convention recommends snake_case.
                </p>
              )}
            </div>
          )}
        </div>

        <Separator />

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-separator`}>Source boundaries</Label>
          <Select
            value={separator.id}
            disabled={isPimSource}
            onValueChange={(value) => {
              if (!value) return
              const next =
                SEPARATOR_PRESETS[value as keyof typeof SEPARATOR_PRESETS]
              if (!onSeparatorChange(next)) {
                toast.error(
                  "Unlock segments and fix separator errors before changing the format."
                )
              }
            }}
          >
            <SelectTrigger id={`${idPrefix}-separator`} className="w-full">
              <SelectValue>{separator.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.values(SEPARATOR_PRESETS).map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isPimSource && (
            <p className="text-[10px] text-muted-foreground">
              pim/v0.1 source uses Markdown headings.
            </p>
          )}
        </div>

        <Separator />

        <IssuesPanel issues={issues} onCopyFixRequest={onCopyFixRequest} />
      </div>
    </section>
  )
})
