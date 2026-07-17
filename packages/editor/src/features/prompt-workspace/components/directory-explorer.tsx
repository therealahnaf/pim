import { memo, useCallback, useState } from "react"
import {
  ChevronRight,
  File,
  FilePlus2,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  LoaderCircle,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  X,
} from "lucide-react"

import { Button } from "@pim/editor/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@pim/editor/components/ui/collapsible"
import { Input } from "@pim/editor/components/ui/input"
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
} from "@pim/editor/components/ui/sidebar"

import type {
  DirectoryEntryNode,
  MountedDirectoryController,
} from "../hooks/use-mounted-directory"
import {
  findPimMappingsForPath,
  isValidPimName,
  PIM_CONFIG_FILE,
} from "@pim/core"

interface DirectoryTreeItemProps {
  entry: DirectoryEntryNode
  controller: MountedDirectoryController
}

const DirectoryTreeItem = memo(function DirectoryTreeItem({
  entry,
  controller,
}: DirectoryTreeItemProps) {
  if (entry.kind === "file") {
    const isPimConfig = entry.path === PIM_CONFIG_FILE
    const mappings = controller.pimConfig
      ? findPimMappingsForPath(controller.pimConfig, entry.path)
      : []
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          isActive={controller.activeFile?.path === entry.path}
          tooltip={entry.path}
          aria-disabled={isPimConfig}
          onClick={() => {
            if (!isPimConfig) void controller.openFile(entry)
          }}
        >
          {isPimConfig ? <Settings2 /> : <File />}
          <span>{entry.name}</span>
          {mappings[0] && controller.activeFile?.path !== entry.path && (
            <span className="ml-auto max-w-16 truncate font-mono text-[9px] text-sidebar-foreground/45">
              {mappings[0].name}
            </span>
          )}
          {controller.activeFile?.path === entry.path && controller.isDirty && (
            <span
              className="ml-auto size-1.5 shrink-0 rounded-full bg-primary"
              aria-label="Unsaved changes"
            />
          )}
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  const isLoading = controller.loadingPaths.has(entry.path)
  return (
    <SidebarMenuItem>
      <Collapsible
        className="group/directory"
        onOpenChange={(open) => {
          controller.selectDirectory(entry.path)
          if (open) void controller.expandDirectory(entry.path)
        }}
      >
        <SidebarMenuButton
          render={<CollapsibleTrigger />}
          isActive={controller.selectedDirectoryPath === entry.path}
          tooltip={entry.path}
        >
          <ChevronRight className="transition-transform group-data-[state=open]/directory:rotate-90" />
          <Folder />
          <span>{entry.name}</span>
        </SidebarMenuButton>
        <CollapsibleContent>
          <SidebarMenuSub>
            {isLoading && <SidebarMenuSkeleton showIcon />}
            {entry.children?.map((child) => (
              <DirectoryTreeItem
                key={child.path}
                entry={child}
                controller={controller}
              />
            ))}
            {entry.children?.length === 0 && (
              <li className="px-2 py-1 text-[10px] text-sidebar-foreground/50">
                Empty folder
              </li>
            )}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>
    </SidebarMenuItem>
  )
})

type CreationKind = "file" | "directory"

interface CreateEntryFormProps {
  kind: CreationKind
  targetLabel: string
  onCancel: () => void
  onCreate: (name: string) => Promise<boolean>
}

function CreateEntryForm({
  kind,
  targetLabel,
  onCancel,
  onCreate,
}: CreateEntryFormProps) {
  const [name, setName] = useState("")
  const [isCreating, setIsCreating] = useState(false)

  const submit = useCallback(async () => {
    setIsCreating(true)
    const created = await onCreate(name)
    setIsCreating(false)
    if (created) onCancel()
  }, [name, onCancel, onCreate])

  return (
    <form
      className="mx-2 mb-2 border border-sidebar-border bg-background p-2"
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <p className="mb-1.5 truncate text-[10px] text-muted-foreground">
        New {kind} in {targetLabel}
      </p>
      <div className="flex gap-1">
        <Input
          autoFocus
          value={name}
          aria-label={`New ${kind} name`}
          placeholder={kind === "file" ? "prompt.md" : "prompts"}
          className="h-7 min-w-0 flex-1 font-mono text-xs"
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") onCancel()
          }}
        />
        <Button
          type="submit"
          size="icon-sm"
          aria-label={`Create ${kind}`}
          disabled={isCreating}
        >
          {isCreating ? <LoaderCircle className="animate-spin" /> : <Save />}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Cancel new ${kind}`}
          onClick={onCancel}
        >
          <X />
        </Button>
      </div>
    </form>
  )
}

interface DirectoryExplorerProps {
  controller: MountedDirectoryController
  idPrefix: string
}

function AgentMappingEditor({
  controller,
}: {
  controller: MountedDirectoryController
}) {
  const [isAdding, setIsAdding] = useState(false)
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const config = controller.pimConfig
  const activeFile = controller.activeFile
  if (!config || !activeFile?.path.endsWith(".prompt.md")) return null

  const promptPrefix =
    config.workspace.promptDirectory === "."
      ? ""
      : `${config.workspace.promptDirectory}/`
  if (promptPrefix && !activeFile.path.startsWith(promptPrefix)) return null
  const configuredPath = promptPrefix
    ? activeFile.path.slice(promptPrefix.length)
    : activeFile.path
  const mappings = controller.activeMappings.filter(
    (mapping) => mapping.kind === "agents"
  )

  const addMapping = async () => {
    if (!isValidPimName(name)) {
      setError("Use a lowercase name with letters, numbers, _ or -.")
      return
    }
    if (config.agents[name]) {
      setError("That agent name is already mapped.")
      return
    }
    setIsSaving(true)
    const saved = await controller.savePimConfig({
      ...config,
      agents: { ...config.agents, [name]: configuredPath },
    })
    setIsSaving(false)
    if (!saved) {
      setError("The mapping could not be saved.")
      return
    }
    setName("")
    setError(null)
    setIsAdding(false)
  }

  const removeMapping = async (mappingName: string) => {
    setIsSaving(true)
    const saved = await controller.savePimConfig({
      ...config,
      agents: Object.fromEntries(
        Object.entries(config.agents).filter(([key]) => key !== mappingName)
      ),
    })
    setIsSaving(false)
    if (!saved) setError("The mapping could not be removed.")
  }

  return (
    <div className="mt-1.5 border-t border-sidebar-border pt-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-sidebar-foreground/70">
          Agent aliases
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="size-5"
          aria-label="Add agent mapping"
          disabled={isSaving}
          onClick={() => setIsAdding(true)}
        >
          <Plus />
        </Button>
      </div>
      {mappings.length > 0 ? (
        <div className="mt-1 flex flex-wrap gap-1">
          {mappings.map((mapping) => (
            <span
              key={mapping.name}
              className="inline-flex items-center gap-0.5 border border-sidebar-border px-1 font-mono text-[9px] text-sidebar-foreground/70"
            >
              {mapping.name}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="size-3.5"
                aria-label={`Remove ${mapping.name} agent mapping`}
                disabled={isSaving}
                onClick={() => void removeMapping(mapping.name)}
              >
                <X className="size-2" />
              </Button>
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-0.5 text-sidebar-foreground/45">No agent alias</p>
      )}

      {isAdding && (
        <form
          className="mt-1.5"
          onSubmit={(event) => {
            event.preventDefault()
            void addMapping()
          }}
        >
          <div className="flex gap-1">
            <Input
              autoFocus
              value={name}
              aria-label="Agent mapping name"
              aria-invalid={Boolean(error)}
              placeholder="support"
              className="h-6 min-w-0 flex-1 font-mono text-[10px]"
              onChange={(event) => {
                setName(event.target.value)
                setError(null)
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setIsAdding(false)
              }}
            />
            <Button
              type="submit"
              size="icon-xs"
              className="size-6"
              aria-label="Save agent mapping"
              disabled={isSaving}
            >
              {isSaving ? <LoaderCircle className="animate-spin" /> : <Save />}
            </Button>
          </div>
          {error && <p className="mt-1 text-destructive">{error}</p>}
        </form>
      )}
    </div>
  )
}

export const DirectoryExplorer = memo(function DirectoryExplorer({
  controller,
  idPrefix,
}: DirectoryExplorerProps) {
  const [creationKind, setCreationKind] = useState<CreationKind | null>(null)
  const targetLabel = controller.selectedDirectoryPath
    ? `/${controller.selectedDirectoryPath}`
    : `/${controller.directory?.name ?? ""}`

  return (
    <section
      className="flex min-h-36 flex-col bg-sidebar"
      aria-labelledby={`${idPrefix}-files-title`}
    >
      <SidebarHeader className="h-12 shrink-0 justify-center border-b border-sidebar-border px-3 py-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 id={`${idPrefix}-files-title`} className="text-xs font-medium">
              Files
            </h2>
            <p className="truncate text-[10px] text-sidebar-foreground/60">
              {controller.pimConfig?.workspace.name ??
                controller.directory?.name ??
                "Local prompt workspace"}
            </p>
          </div>
          <div className="flex items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Mount directory"
              title="Mount directory"
              disabled={!controller.isSupported || controller.isMounting}
              onClick={() => void controller.mountDirectory()}
            >
              {controller.isMounting ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <FolderOpen />
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Refresh directory"
              title="Refresh directory"
              disabled={!controller.directory}
              onClick={() =>
                void controller.refreshDirectory(
                  controller.selectedDirectoryPath
                )
              }
            >
              <RefreshCw />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="New file"
              title="New file"
              disabled={!controller.directory}
              onClick={() => {
                controller.clearError()
                setCreationKind("file")
              }}
            >
              <FilePlus2 />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="New folder"
              title="New folder"
              disabled={!controller.directory}
              onClick={() => {
                controller.clearError()
                setCreationKind("directory")
              }}
            >
              <FolderPlus />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Save active file"
              title="Save active file (Ctrl+S)"
              disabled={
                !controller.activeFile ||
                !controller.isDirty ||
                controller.isSaving
              }
              onClick={() => void controller.saveActiveFile()}
            >
              {controller.isSaving ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Save />
              )}
            </Button>
          </div>
        </div>
      </SidebarHeader>

      {creationKind && (
        <CreateEntryForm
          kind={creationKind}
          targetLabel={targetLabel}
          onCancel={() => setCreationKind(null)}
          onCreate={
            creationKind === "file"
              ? controller.createFile
              : controller.createDirectory
          }
        />
      )}

      <SidebarContent className="min-h-20">
        {!controller.directory ? (
          <div className="flex min-h-28 flex-col items-center justify-center gap-2 px-5 text-center">
            <HardDrive className="size-5 text-sidebar-foreground/45" />
            <p className="text-[11px] text-sidebar-foreground/60">
              {controller.isSupported
                ? "Mount a local directory to browse and edit prompt files."
                : "Directory mounting requires a Chromium-based browser."}
            </p>
            {controller.isSupported && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void controller.mountDirectory()}
              >
                <FolderOpen data-icon="inline-start" />
                Mount directory
              </Button>
            )}
          </div>
        ) : (
          <SidebarGroup className="p-2">
            <SidebarGroupLabel className="pr-8">Explorer</SidebarGroupLabel>
            <SidebarGroupAction
              aria-label="Refresh mounted directory"
              title="Refresh mounted directory"
              onClick={() => void controller.refreshDirectory("")}
            >
              <RefreshCw />
            </SidebarGroupAction>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={controller.selectedDirectoryPath === ""}
                    onClick={() => controller.selectDirectory("")}
                  >
                    <HardDrive />
                    <span>{controller.directory.name}</span>
                  </SidebarMenuButton>
                  <SidebarMenuSub>
                    {controller.loadingPaths.has("") && (
                      <SidebarMenuSkeleton showIcon />
                    )}
                    {controller.directory.entries.map((entry) => (
                      <DirectoryTreeItem
                        key={entry.path}
                        entry={entry}
                        controller={controller}
                      />
                    ))}
                    {controller.directory.entries.length === 0 && (
                      <li className="px-2 py-1 text-[10px] text-sidebar-foreground/50">
                        Empty directory
                      </li>
                    )}
                  </SidebarMenuSub>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      {(controller.directory || controller.activeFile || controller.error) && (
        <div className="shrink-0 border-t border-sidebar-border px-3 py-2 text-[10px]">
          {controller.directory && (
            <div className="mb-1 flex items-center justify-between gap-2 text-sidebar-foreground/60">
              <p className="flex min-w-0 items-center gap-1.5">
                <span
                  className={`size-1.5 shrink-0 rounded-full ${
                    controller.pimWorkspaceStatus === "ready"
                      ? "bg-emerald-500"
                      : controller.pimWorkspaceStatus === "invalid-config"
                        ? "bg-destructive"
                        : "bg-amber-500"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">
                  {controller.pimWorkspaceStatus === "ready"
                    ? `pim/v0.1${
                        controller.pimConfigDiagnostics.length
                          ? ` · ${controller.pimConfigDiagnostics.length} warning`
                          : ""
                      }`
                    : controller.pimWorkspaceStatus === "invalid-config"
                      ? "Invalid pim.yaml"
                      : "Folder has no pim.yaml"}
                </span>
              </p>
              {controller.pimWorkspaceStatus === "missing-config" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="h-5 shrink-0 px-1.5 text-[9px]"
                  disabled={controller.isInitializingPim}
                  onClick={() => void controller.initializePimWorkspace()}
                >
                  {controller.isInitializingPim
                    ? "Creating…"
                    : "Initialize PIM"}
                </Button>
              )}
            </div>
          )}
          {controller.pimWorkspaceStatus === "invalid-config" &&
            controller.pimConfigDiagnostics[0] && (
              <p className="mb-1 text-destructive" role="alert">
                {controller.pimConfigDiagnostics[0].path}:{" "}
                {controller.pimConfigDiagnostics[0].message}
              </p>
            )}
          {controller.activeFile && (
            <p className="flex min-w-0 items-center gap-1.5 text-sidebar-foreground/65">
              <span
                className={`size-1.5 shrink-0 rounded-full ${
                  controller.isDirty ? "bg-primary" : "bg-emerald-500"
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{controller.activeFile.path}</span>
            </p>
          )}
          <AgentMappingEditor controller={controller} />
          {controller.error && (
            <p className="mt-1 text-destructive" role="alert">
              {controller.error}
            </p>
          )}
        </div>
      )}
    </section>
  )
})
