import { ThemeProvider } from "next-themes"

import { Toaster } from "@pim/editor/components/ui/sonner"
import { TooltipProvider } from "@pim/editor/components/ui/tooltip"
import { PromptWorkspacePage } from "@pim/editor/features/prompt-workspace/components/prompt-workspace-page"
import type { PromptInlineCompletionProvider } from "@pim/editor/inline-completion"

export interface PimWorkbenchProps {
  inlineCompletionProvider?: PromptInlineCompletionProvider
}

export function PimWorkbench({
  inlineCompletionProvider,
}: PimWorkbenchProps = {}) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <TooltipProvider>
        <PromptWorkspacePage
          inlineCompletionProvider={inlineCompletionProvider}
        />
        <Toaster />
      </TooltipProvider>
    </ThemeProvider>
  )
}
