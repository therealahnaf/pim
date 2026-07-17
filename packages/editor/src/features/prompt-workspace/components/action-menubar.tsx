import { memo, useRef } from "react"
import { Braces, FileDown, FileUp, TextQuote } from "lucide-react"

import { Button } from "@pim/editor/components/ui/button"
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from "@pim/editor/components/ui/menubar"

interface ActionMenubarProps {
  onPreview: () => void
  onSaveMarkdown: () => void
  onCopyFString: () => void
  onCopyDocstring: () => void
  onImport: (file: File) => void
}

export const ActionMenubar = memo(function ActionMenubar({
  onPreview,
  onSaveMarkdown,
  onCopyFString,
  onCopyDocstring,
  onImport,
}: ActionMenubarProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <Menubar
        aria-label="Prompt actions"
        className="h-8 border-0 bg-transparent p-0"
      >
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="rounded-none"
          onClick={onPreview}
        >
          Preview
        </Button>

        <MenubarMenu>
          <MenubarTrigger>Export</MenubarTrigger>
          <MenubarContent align="end">
            <MenubarItem onClick={onSaveMarkdown}>
              <FileDown />
              Save as .md
            </MenubarItem>
            <MenubarSub>
              <MenubarSubTrigger>
                <Braces />
                Copy
              </MenubarSubTrigger>
              <MenubarSubContent>
                <MenubarItem onClick={onCopyFString}>
                  Copy as f-string
                </MenubarItem>
                <MenubarItem onClick={onCopyDocstring}>
                  <TextQuote />
                  Copy as docstring
                </MenubarItem>
              </MenubarSubContent>
            </MenubarSub>
          </MenubarContent>
        </MenubarMenu>

        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="rounded-none"
          onClick={() => inputRef.current?.click()}
        >
          <FileUp />
          Import
        </Button>
      </Menubar>
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        accept=".md,.txt,text/markdown,text/plain"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onImport(file)
          event.target.value = ""
        }}
      />
    </>
  )
})
