import type { ReactNode } from "react"

import type { MountedDirectoryController } from "../hooks/use-mounted-directory"
import { DirectoryExplorer } from "./directory-explorer"

interface LeftWorkspacePanelProps {
  controller: MountedDirectoryController
  idPrefix: string
  children: ReactNode
}

export function LeftWorkspacePanel({
  controller,
  idPrefix,
  children,
}: LeftWorkspacePanelProps) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar">
      <div className="max-h-[46%] min-h-36 shrink-0 overflow-hidden border-b border-sidebar-border">
        <DirectoryExplorer controller={controller} idPrefix={idPrefix} />
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  )
}
