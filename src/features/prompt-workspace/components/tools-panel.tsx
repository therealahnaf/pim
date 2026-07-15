import { memo, useCallback, useState } from "react"
import { ExternalLink, Plus } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"

import { getModelsForProvider } from "../domain/models"
import { getProviderPreset, PROVIDER_PRESETS } from "../domain/provider-presets"
import { SEPARATOR_PRESETS } from "../domain/separators"
import type {
  ModelDefinition,
  ProviderId,
  PromptVariable,
  SeparatorDefinition,
} from "../domain/types"
import { isSnakeCase, validateVariableName } from "../domain/validation"
import type { DuplicateIssue } from "../domain/duplicate-detection"
import { DuplicateIssuesPanel } from "./duplicate-issues-panel"

interface ToolsPanelProps {
  idPrefix: string
  model: ModelDefinition
  providerId: ProviderId
  tokenCount: number
  isCounting: boolean
  isTokenEstimate: boolean
  variables: PromptVariable[]
  separator: SeparatorDefinition
  duplicateIssues: DuplicateIssue[]
  onModelChange: (modelId: string) => void
  onProviderChange: (providerId: ProviderId) => void
  onAddVariable: (name: string) => void
  onSeparatorChange: (separator: SeparatorDefinition) => boolean
  onCopyFixRequest: (issues: DuplicateIssue[]) => void
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value)
}

export const ToolsPanel = memo(function ToolsPanel({
  idPrefix,
  model,
  providerId,
  tokenCount,
  isCounting,
  isTokenEstimate,
  variables,
  separator,
  duplicateIssues,
  onModelChange,
  onProviderChange,
  onAddVariable,
  onSeparatorChange,
  onCopyFixRequest,
}: ToolsPanelProps) {
  const [isAddingVariable, setIsAddingVariable] = useState(false)
  const [variableName, setVariableName] = useState("")
  const [variableError, setVariableError] = useState<string | null>(null)
  const percentage = Math.min((tokenCount / model.contextWindow) * 100, 100)
  const remaining = Math.max(model.contextWindow - tokenCount, 0)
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
      className="flex h-full min-h-0 flex-col bg-card"
      aria-labelledby={`${idPrefix}-tools-title`}
    >
      <div className="flex h-12 shrink-0 items-center border-b px-4">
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
          <div className="space-y-2 border bg-muted/30 p-2 text-[10px] text-muted-foreground">
            <p>{providerPreset.description}</p>
            <div className="flex flex-wrap gap-1">
              {providerPreset.segments.map((segment) => (
                <Badge
                  key={segment.name}
                  variant="outline"
                  className="rounded-sm px-1 py-0 font-mono text-[9px] font-normal"
                >
                  {segment.name} → {segment.role}
                </Badge>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <span>
                Recommends{" "}
                {SEPARATOR_PRESETS[providerPreset.recommendedSeparatorId].label}
              </span>
              <a
                href={providerPreset.documentationUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
              >
                Guidance <ExternalLink className="size-2.5" />
              </a>
            </div>
            <p>Recommendations only; existing prompt content is unchanged.</p>
          </div>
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

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span>Available context</span>
            <span className="text-muted-foreground tabular-nums">
              {formatNumber(tokenCount)} / {formatNumber(model.contextWindow)}
            </span>
          </div>
          <Progress
            value={percentage}
            aria-label={`${percentage.toFixed(1)}% context used`}
          />
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>{formatNumber(remaining)} remaining</span>
            <span>
              {isCounting
                ? "Counting…"
                : `${percentage.toFixed(2)}% used${isTokenEstimate ? " · estimate" : ""}`}
            </span>
          </div>
        </div>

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
                className="font-mono font-normal"
              >
                {variable.name}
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
          <Label htmlFor={`${idPrefix}-separator`}>Separator</Label>
          <Select
            value={separator.id}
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
          <div className="border bg-muted/40 p-2 font-mono text-[10px] text-muted-foreground">
            {separator.openStart}segment{separator.openEnd} …{" "}
            {separator.mode === "paired"
              ? `${separator.closeStart}segment${separator.closeEnd}`
              : "content continues until the next heading"}
          </div>
          <p className="text-[10px] text-muted-foreground">
            Lines beginning with <code className="font-mono">//</code> are
            project comments and are excluded from output.
          </p>
        </div>

        <Separator />

        <DuplicateIssuesPanel
          issues={duplicateIssues}
          onCopyFixRequest={onCopyFixRequest}
        />
      </div>
    </section>
  )
})
