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
  RefreshCw,
  Save,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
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
} from "@/components/ui/sidebar"

import type {
  DirectoryEntryNode,
  MountedDirectoryController,
} from "../hooks/use-mounted-directory"

interface DirectoryTreeItemProps {
  entry: DirectoryEntryNode
  controller: MountedDirectoryController
}

const DirectoryTreeItem = memo(function DirectoryTreeItem({
  entry,
  controller,
}: DirectoryTreeItemProps) {
  if (entry.kind === "file") {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          isActive={controller.activeFile?.path === entry.path}
          tooltip={entry.path}
          onClick={() => void controller.openFile(entry)}
        >
          <File />
          <span>{entry.name}</span>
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
              {controller.directory?.name ?? "Local prompt workspace"}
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

      {(controller.activeFile || controller.error) && (
        <div className="shrink-0 border-t border-sidebar-border px-3 py-2 text-[10px]">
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
