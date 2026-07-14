import { memo, useCallback, useState } from "react"
import { Plus } from "lucide-react"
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

import { MODEL_REGISTRY } from "../domain/models"
import { SEPARATOR_PRESETS } from "../domain/separators"
import type {
  ModelDefinition,
  PromptVariable,
  SeparatorDefinition,
} from "../domain/types"
import { isSnakeCase, validateVariableName } from "../domain/validation"

interface ToolsPanelProps {
  idPrefix: string
  model: ModelDefinition
  tokenCount: number
  isCounting: boolean
  variables: PromptVariable[]
  separator: SeparatorDefinition
  onModelChange: (modelId: string) => void
  onAddVariable: (name: string) => void
  onSeparatorChange: (separator: SeparatorDefinition) => boolean
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value)
}

export const ToolsPanel = memo(function ToolsPanel({
  idPrefix,
  model,
  tokenCount,
  isCounting,
  variables,
  separator,
  onModelChange,
  onAddVariable,
  onSeparatorChange,
}: ToolsPanelProps) {
  const [isAddingVariable, setIsAddingVariable] = useState(false)
  const [variableName, setVariableName] = useState("")
  const [variableError, setVariableError] = useState<string | null>(null)
  const percentage = Math.min((tokenCount / model.contextWindow) * 100, 100)
  const remaining = Math.max(model.contextWindow - tokenCount, 0)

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
          <Label htmlFor={`${idPrefix}-model`}>Model</Label>
          <Select
            value={model.id}
            onValueChange={(value) => value && onModelChange(value)}
          >
            <SelectTrigger id={`${idPrefix}-model`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODEL_REGISTRY.map((item) => (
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
              {isCounting ? "Counting…" : `${percentage.toFixed(2)}% used`}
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
                toast.error("Fix separator errors before changing the format.")
              }
            }}
          >
            <SelectTrigger id={`${idPrefix}-separator`} className="w-full">
              <SelectValue />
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
            {separator.closeStart}segment
            {separator.closeEnd}
          </div>
        </div>
      </div>
    </section>
  )
})
