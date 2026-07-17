import { ThemeProvider } from "next-themes"

import { Toaster } from "@pim/editor/components/ui/sonner"
import { TooltipProvider } from "@pim/editor/components/ui/tooltip"
import { PromptWorkspacePage } from "@pim/editor/features/prompt-workspace/components/prompt-workspace-page"

export function PimWorkbench() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <TooltipProvider>
        <PromptWorkspacePage />
        <Toaster />
      </TooltipProvider>
    </ThemeProvider>
  )
}
