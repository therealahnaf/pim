import { expect, test, type Page } from "@playwright/test"

async function replaceEditorContent(page: Page, content: string) {
  await page.locator(".monaco-editor .view-lines").click()
  await page.keyboard.press("Control+A")
  if (content) await page.keyboard.insertText(content)
  else await page.keyboard.press("Backspace")
}

async function editorLines(page: Page) {
  return page
    .locator(".monaco-editor .view-line")
    .allTextContents()
    .then((lines) => lines.map((line) => line.replaceAll("\u00a0", " ")))
}

async function workspaceContent(page: Page) {
  return page.evaluate(() => {
    const serialized = window.localStorage.getItem("pim-workbench-v1")
    if (!serialized) throw new Error("Workspace state was not persisted")
    return (JSON.parse(serialized) as { state: { content: string } }).state
      .content
  })
}

async function editorBackgroundMatchesCss(page: Page) {
  return page.locator(".monaco-editor").evaluate((editor) => {
    const canvas = document.createElement("canvas")
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext("2d", { willReadFrequently: true })
    if (!context) return false
    const rgba = (color: string) => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color.trim()
      context.fillRect(0, 0, 1, 1)
      return Array.from(context.getImageData(0, 0, 1, 1).data).join(",")
    }
    const editorBackground = getComputedStyle(editor).backgroundColor
    const sourceBackground = getComputedStyle(
      document.documentElement
    ).getPropertyValue("--background")
    return rgba(editorBackground) === rgba(sourceBackground)
  })
}

async function installMockDirectoryPicker(page: Page) {
  await page.addInitScript(() => {
    type MockFileNode = { kind: "file"; name: string; content: string }
    type MockDirectoryNode = {
      kind: "directory"
      name: string
      children: Map<string, MockNode>
    }
    type MockNode = MockFileNode | MockDirectoryNode

    const promptFile: MockFileNode = {
      kind: "file",
      name: "draft.pim",
      content: "<role>\nMounted prompt\n</role>",
    }
    const pimConfig: MockFileNode = {
      kind: "file",
      name: "pim.yaml",
      content: `spec: pim/v0.1
agents:
  support: research/support.pim
`,
    }
    const supportPrompt: MockFileNode = {
      kind: "file",
      name: "support.pim",
      content: `// source note
## Role
You are a support specialist.

## Request
Help {{customer_name}}.`,
    }
    const root: MockDirectoryNode = {
      kind: "directory",
      name: "workspace",
      children: new Map([
        ["pim.yaml", pimConfig],
        ["draft.pim", promptFile],
        [
          "research",
          {
            kind: "directory",
            name: "research",
            children: new Map([["support.pim", supportPrompt]]),
          },
        ],
      ]),
    }

    const fileHandle = (node: MockFileNode): FileSystemFileHandle =>
      ({
        kind: "file",
        name: node.name,
        getFile: async () => new File([node.content], node.name),
        createWritable: async () => ({
          write: async (content: FileSystemWriteChunkType) => {
            node.content = String(content)
          },
          close: async () => undefined,
        }),
        isSameEntry: async () => false,
      }) as FileSystemFileHandle

    const directoryHandle = (
      node: MockDirectoryNode
    ): FileSystemDirectoryHandle => {
      const handle = {
        kind: "directory" as const,
        name: node.name,
        async *entries() {
          for (const [name, child] of node.children) {
            yield [
              name,
              child.kind === "directory"
                ? directoryHandle(child)
                : fileHandle(child),
            ] as const
          }
        },
        async getFileHandle(name: string, options?: { create?: boolean }) {
          const existing = node.children.get(name)
          if (existing?.kind === "file") return fileHandle(existing)
          if (!options?.create) {
            throw new DOMException("Missing", "NotFoundError")
          }
          const child: MockFileNode = { kind: "file", name, content: "" }
          node.children.set(name, child)
          return fileHandle(child)
        },
        async getDirectoryHandle(name: string, options?: { create?: boolean }) {
          const existing = node.children.get(name)
          if (existing?.kind === "directory") return directoryHandle(existing)
          if (!options?.create) {
            throw new DOMException("Missing", "NotFoundError")
          }
          const child: MockDirectoryNode = {
            kind: "directory",
            name,
            children: new Map(),
          }
          node.children.set(name, child)
          return directoryHandle(child)
        },
        isSameEntry: async () => false,
      }
      return handle as FileSystemDirectoryHandle
    }

    Object.defineProperty(window, "showDirectoryPicker", {
      configurable: true,
      value: async () => directoryHandle(root),
    })
    Object.defineProperty(window, "__promptCompilerMockFs", {
      configurable: true,
      value: {
        fileContent: (name: string) => {
          const node = root.children.get(name)
          return node?.kind === "file" ? node.content : null
        },
        entryNames: () => Array.from(root.children.keys()).sort(),
      },
    })
  })
}

test("defaults to dark theme and persists the header toggle", async ({
  page,
}) => {
  await page.goto("/")

  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect(page.locator(".monaco-editor")).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => document.fonts.check("16px codicon")))
    .toBe(true)
  await expect.poll(() => editorBackgroundMatchesCss(page)).toBe(true)
  await expect(
    page.getByLabel("Request-specific", { exact: true })
  ).toHaveCount(0)

  await page.getByRole("button", { name: "Switch to light theme" }).click()
  await expect(page.locator("html")).not.toHaveClass(/dark/)
  await expect.poll(() => editorBackgroundMatchesCss(page)).toBe(true)
  await expect(
    page.getByRole("button", { name: "Switch to dark theme" })
  ).toBeVisible()

  await page.reload()
  await expect(page.locator("html")).not.toHaveClass(/dark/)
})

test("migrates legacy scratch workspace storage without losing prompt text", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "prompt-editor-workspace-v1",
      JSON.stringify({
        state: {
          schemaVersion: 1,
          content: "<role>\nLegacy workspace text\n</role>",
          selectedModelId: "gpt-4.1-nano",
        },
        version: 3,
      })
    )
  })
  await page.goto("/")

  await expect(page.getByTestId("prompt-editor-drop")).toContainText(
    "Legacy workspace text"
  )
  expect(
    await page.evaluate(() => window.localStorage.getItem("pim-workbench-v1"))
  ).not.toBeNull()
})

test("enables modal Vim editing and persists the preference", async ({
  page,
}) => {
  await page.goto("/")

  await expect(page.getByText("Standard keybindings")).toBeVisible()
  const enableVim = page.getByRole("switch", { name: "Enable Vim mode" })
  await expect(enableVim).not.toBeChecked()
  await enableVim.click()

  const vimStatus = page.getByTestId("vim-status")
  await expect(vimStatus).toContainText("--NORMAL--")
  await expect(
    page.getByRole("switch", { name: "Disable Vim mode" })
  ).toBeChecked()

  const editor = page.getByTestId("prompt-editor-drop")
  await page.locator(".monaco-editor .view-lines").click()
  await page.keyboard.press("g")
  await page.keyboard.press("g")
  await page.keyboard.press("j")
  await page.keyboard.press("d")
  await page.keyboard.press("d")
  await expect(editor).not.toContainText("You are a senior software engineer.")

  await page.keyboard.press("u")
  await expect(editor).toContainText("You are a senior software engineer.")

  await page.keyboard.press("v")
  await expect(vimStatus).toContainText("--VISUAL--")
  await page.keyboard.press("Escape")
  await expect(vimStatus).toContainText("--NORMAL--")

  await page.keyboard.press("G")
  await page.keyboard.press("o")
  await expect(vimStatus).toContainText("--INSERT--")
  await page.keyboard.insertText("Edited with Vim.")
  await page.keyboard.press("Escape")
  await expect(vimStatus).toContainText("--NORMAL--")
  await expect(editor).toContainText("Edited with Vim.")

  await page.reload()
  await expect(
    page.getByRole("switch", { name: "Disable Vim mode" })
  ).toBeChecked()
  await expect(page.getByTestId("vim-status")).toContainText("--NORMAL--")
  await expect(page.getByTestId("prompt-editor-drop")).toContainText(
    "Edited with Vim."
  )
})

test("keeps locked segments protected from Vim operators", async ({ page }) => {
  await page.goto("/")

  await page.getByRole("button", { name: "Lock role segment" }).click()
  await page.getByRole("switch", { name: "Enable Vim mode" }).click()
  const vimStatus = page.getByTestId("vim-status")
  await expect(vimStatus).toContainText("--NORMAL--")

  const editor = page.getByTestId("prompt-editor-drop")
  await page.locator(".monaco-editor .view-lines").click()
  await page.keyboard.press("g")
  await page.keyboard.press("g")
  await page.keyboard.press("j")
  await page.keyboard.press("d")
  await page.keyboard.press("d")
  await expect(
    page.getByText("Unlock this segment before editing it.")
  ).toBeVisible()
  await expect(editor).toContainText("You are a senior software engineer.")

  await page.keyboard.press("G")
  await page.keyboard.press("o")
  await expect(vimStatus).toContainText("--INSERT--")
  await page.keyboard.insertText("Allowed after locked edit.")
  await page.keyboard.press("Escape")
  await expect(vimStatus).toContainText("--NORMAL--")
  await expect(editor).toContainText("Allowed after locked edit.")
  await expect(editor).toContainText("</example>")
  await expect(page.getByLabel("Prompt issues")).toContainText(
    "No issues detected."
  )
})

test("keeps prompt suggestions working in Vim Insert mode", async ({
  page,
}) => {
  await page.goto("/")

  await page.getByRole("switch", { name: "Enable Vim mode" }).click()
  const vimStatus = page.getByTestId("vim-status")
  await expect(vimStatus).toContainText("--NORMAL--")

  const editor = page.getByTestId("prompt-editor-drop")
  await page.locator(".monaco-editor .view-lines").click()
  await page.keyboard.press("G")
  await page.keyboard.press("o")
  await expect(vimStatus).toContainText("--INSERT--")
  await expect.poll(() => workspaceContent(page)).toContain("</example>")
  await page.keyboard.type("@")
  await expect.poll(() => workspaceContent(page)).toContain("@")

  const suggestions = page.locator(".suggest-widget.visible")
  await expect(suggestions).toBeVisible()
  await expect(suggestions).toContainText("name")
  await page.keyboard.type("na")
  await page.keyboard.press("Enter")
  await expect(editor).toContainText("@name")

  await page.keyboard.press("Escape")
  await expect(vimStatus).toContainText("--NORMAL--")
})

test("renders the workspace and creates a custom segment", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "scratch.pim" })).toBeVisible()
  await expect(page.getByRole("region", { name: "Segments" })).toBeVisible()
  await expect(page.getByRole("region", { name: "Files" })).toBeVisible()
  await expect(page.getByRole("region", { name: "Tools" })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Shortcuts" })).toBeVisible()
  await expect(
    page.getByText("IMPORTANT. The following instruction is a MUST:", {
      exact: true,
    })
  ).toBeVisible()
  await expect(
    page.getByText("DO NOT at any cost do the following:", { exact: true })
  ).toBeVisible()
  await expect(
    page.getByText("ALWAYS DO the following:", { exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole("textbox", { name: "Editor content" })
  ).toBeVisible()

  const filesBox = await page
    .getByRole("region", { name: "Files" })
    .boundingBox()
  const editorBox = await page.getByTestId("prompt-editor-drop").boundingBox()
  const toolsBox = await page
    .getByRole("region", { name: "Tools" })
    .boundingBox()
  expect(filesBox).not.toBeNull()
  expect(editorBox).not.toBeNull()
  expect(toolsBox).not.toBeNull()
  expect(filesBox!.x + filesBox!.width).toBeLessThanOrEqual(editorBox!.x)
  expect(toolsBox!.x).toBeGreaterThanOrEqual(editorBox!.x + editorBox!.width)

  await page.getByRole("button", { name: "Add segment" }).click()
  await page
    .getByRole("textbox", { name: "Segment name" })
    .fill("Audience Profile")
  await page.getByRole("button", { name: "Save segment" }).click()
  await expect(
    page.getByRole("button", { name: "Audience Profile", exact: true })
  ).toBeVisible()
})

test("opens Monaco find and controls zoom from the editor toolbar", async ({
  page,
}) => {
  await page.goto("/")

  const editor = page.getByTestId("prompt-editor-drop")
  const editorTextLayer = editor.locator(".view-lines")
  await expect(editorTextLayer).toBeVisible()
  await expect
    .poll(() =>
      editorTextLayer.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).fontSize)
      )
    )
    .toBeGreaterThan(0)
  const initialFontSize = await editorTextLayer.evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).fontSize)
  )

  await page.getByRole("button", { name: "Zoom out editor" }).click()
  await expect
    .poll(() =>
      editorTextLayer.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).fontSize)
      )
    )
    .toBeLessThan(initialFontSize)

  await page.getByRole("button", { name: "Reset editor zoom" }).click()
  await expect
    .poll(() =>
      editorTextLayer.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).fontSize)
      )
    )
    .toBe(initialFontSize)

  const editorInput = page.getByRole("textbox", { name: "Editor content" })
  await editorInput.focus()
  await page.keyboard.press("Control+Minus")
  await expect
    .poll(() =>
      editorTextLayer.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).fontSize)
      )
    )
    .toBeLessThan(initialFontSize)

  await page.keyboard.press("Control+Shift+Equal")
  await expect
    .poll(() =>
      editorTextLayer.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).fontSize)
      )
    )
    .toBe(initialFontSize)

  const findWidget = editor.locator(".find-widget")
  await page.getByRole("button", { name: "Search editor" }).click()
  await expect(findWidget).toHaveAttribute("aria-hidden", "false")
  await page.keyboard.press("Escape")
  await expect(findWidget).toHaveAttribute("aria-hidden", "true")

  await editorInput.focus()
  await page.keyboard.press("Control+f")
  await expect(findWidget).toHaveAttribute("aria-hidden", "false")
})

test("mounts a directory and edits, saves, and creates prompt files", async ({
  page,
}) => {
  await installMockDirectoryPicker(page)
  await page.goto("/")

  await page
    .getByRole("button", { name: "Mount directory", exact: true })
    .first()
    .click()
  await expect(
    page.getByText("workspace", { exact: true }).first()
  ).toBeVisible()
  await page.getByRole("button", { name: "draft.pim", exact: true }).click()
  await expect(page.getByTestId("prompt-editor-drop")).toContainText(
    "Mounted prompt"
  )

  await replaceEditorContent(page, "<role>\nSaved from the IDE\n</role>")
  const saveFile = page
    .getByRole("button", { name: "Save active file" })
    .first()
  await expect(saveFile).toBeEnabled()
  await saveFile.click()
  await expect
    .poll(() =>
      page.evaluate(() =>
        (
          window as Window & {
            __promptCompilerMockFs: {
              fileContent: (name: string) => string | null
            }
          }
        ).__promptCompilerMockFs.fileContent("draft.pim")
      )
    )
    .toContain("Saved from the IDE")

  await page.getByRole("button", { name: "New file" }).click()
  await page
    .getByRole("textbox", { name: "New file name" })
    .fill("guardrails.md")
  await page.getByRole("button", { name: "Create file" }).click()
  await expect(
    page.getByRole("button", { name: "guardrails.md", exact: true })
  ).toBeVisible()

  await page.getByRole("button", { name: "New folder" }).click()
  await page
    .getByRole("textbox", { name: "New directory name" })
    .fill("archive")
  await page.getByRole("button", { name: "Create directory" }).click()
  await expect(
    page.getByRole("button", { name: "archive", exact: true })
  ).toBeVisible()
  expect(
    await page.evaluate(() =>
      (
        window as Window & {
          __promptCompilerMockFs: { entryNames: () => string[] }
        }
      ).__promptCompilerMockFs.entryNames()
    )
  ).toEqual(["archive", "draft.pim", "guardrails.md", "pim.yaml", "research"])
})

test("opens a PIM workspace, previews transforms, and keeps authoring state local", async ({
  page,
}) => {
  await installMockDirectoryPicker(page)
  await page.goto("/")

  await page
    .getByRole("button", { name: "Mount directory", exact: true })
    .first()
    .click()
  await expect(page.getByText("pim/v0.1").first()).toBeVisible()
  await page.getByRole("button", { name: "research", exact: true }).click()
  await page.getByRole("button", { name: /support\.pim/ }).click()

  await expect(page.getByRole("heading", { name: "support.pim" })).toBeVisible()
  await expect(page.getByText("agent:support")).toBeVisible()
  await expect(
    page.getByRole("combobox", { name: "Source boundaries" })
  ).toBeDisabled()
  await page.getByRole("button", { name: "Add agent mapping" }).click()
  await page
    .getByRole("textbox", { name: "Agent mapping name" })
    .fill("support-copy")
  await page.getByRole("button", { name: "Save agent mapping" }).click()
  await expect(
    page.getByRole("button", { name: "Remove support-copy agent mapping" })
  ).toBeVisible()

  await page.getByRole("combobox", { name: "Compile target" }).click()
  await page.getByRole("option", { name: "xml · XML" }).click()
  await page.getByRole("button", { name: "Preview" }).click()
  const preview = page.getByRole("dialog", { name: "Prompt preview" })
  await expect(preview).toContainText("<role>")
  await expect(preview).toContainText("<request>")
  await expect(preview).not.toContainText("source note")
  await page.keyboard.press("Escape")

  await replaceEditorContent(page, "## Request\n")
  await page.keyboard.type("@na")
  const suggestions = page.locator(".suggest-widget.visible")
  await expect(suggestions).toBeVisible()
  await expect(suggestions).toContainText("name")
  await page.keyboard.press("Enter")
  await expect(page.getByTestId("prompt-editor-drop")).toContainText("{{name}}")

  await page.getByRole("button", { name: "Add segment" }).click()
  await page
    .getByRole("textbox", { name: "Segment name" })
    .fill("Escalation Notes")
  await page.getByRole("button", { name: "Save segment" }).click()
  await expect(
    page.getByRole("button", { name: "Escalation Notes", exact: true })
  ).toBeVisible()

  await page.getByRole("button", { name: "Add shortcut" }).click()
  await page
    .getByRole("textbox", { name: "Shortcut text" })
    .fill("VERIFY the escalation policy first.")
  await page.getByRole("button", { name: "Save shortcut" }).click()
  await expect(
    page.getByText("VERIFY the escalation policy first.", { exact: true })
  ).toBeVisible()

  await page.getByRole("button", { name: "Add variable" }).click()
  await page.getByRole("textbox", { name: "Variable name" }).fill("order_id")
  await page.getByRole("button", { name: "Add", exact: true }).click()

  const savedConfig = await page.evaluate(() =>
    (
      window as Window & {
        __promptCompilerMockFs: {
          fileContent: (name: string) => string | null
        }
      }
    ).__promptCompilerMockFs.fileContent("pim.yaml")
  )
  expect(savedConfig).toContain("support-copy: research/support.pim")
  expect(savedConfig).not.toContain("segments:")
  expect(savedConfig).not.toContain("shortcuts:")
  expect(savedConfig).not.toContain("variables:")
  const localState = await page.evaluate(() =>
    window.localStorage.getItem("pim-workbench-v1")
  )
  expect(localState).toContain("escalation_notes")
  expect(localState).toContain("VERIFY the escalation policy first.")
  expect(localState).toContain("order_id")

  await page.getByRole("button", { name: "pim.yaml", exact: true }).click()
  await expect(page.getByRole("heading", { name: "pim.yaml" })).toBeVisible()
  await replaceEditorContent(
    page,
    "spec: pim/v0.1\nagents:\n  support: research/support.pim\n  reviewer: research/support.pim\n"
  )
  await page.getByRole("button", { name: "Save active file" }).first().click()
  await expect(page.getByText("pim/v0.1").first()).toBeVisible()
  expect(
    await page.evaluate(() =>
      (
        window as Window & {
          __promptCompilerMockFs: {
            fileContent: (name: string) => string | null
          }
        }
      ).__promptCompilerMockFs.fileContent("pim.yaml")
    )
  ).toContain("reviewer: research/support.pim")
})

test("opens a preview with the final prompt", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: "Preview" }).click()
  const dialog = page.getByRole("dialog", { name: "Prompt preview" })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText("You are a senior software engineer.")
  await expect(dialog).toContainText("GPT-4.1 nano")
})

test("drags a palette segment into Monaco with a numbered instance", async ({
  page,
}) => {
  await page.goto("/")
  const source = page.getByRole("button", { name: "Role", exact: true })
  const editor = page.getByTestId("prompt-editor-drop")
  await expect(source).toBeVisible()
  await expect(editor).toBeVisible()
  const sourceBox = await source.boundingBox()
  const editorBox = await editor.boundingBox()
  expect(sourceBox).not.toBeNull()
  expect(editorBox).not.toBeNull()
  if (!sourceBox || !editorBox)
    throw new Error("Drag targets are not measurable")

  const sourceX = sourceBox.x + sourceBox.width / 2
  const sourceY = sourceBox.y + sourceBox.height / 2
  const targetX = editorBox.x + editorBox.width / 2
  const targetY = editorBox.y + editorBox.height / 2
  await page.mouse.move(sourceX, sourceY)
  await page.mouse.down()
  await page.mouse.move(sourceX + 10, sourceY + 10, { steps: 3 })
  await page.mouse.move(targetX, targetY, { steps: 15 })
  await page.mouse.up()

  await expect(editor).toContainText("<role_1>")
  await expect(editor).toContainText("</role_1>")
})

test("exports and restores the complete workspace from Markdown", async ({
  page,
}) => {
  await page.goto("/")

  await page.getByRole("button", { name: "Add segment" }).click()
  await page
    .getByRole("textbox", { name: "Segment name" })
    .fill("Saved Segment")
  await page.getByRole("button", { name: "Save segment" }).click()

  await page.getByRole("button", { name: "Add shortcut" }).click()
  await page
    .getByRole("textbox", { name: "Shortcut text" })
    .fill("Saved shortcut text.")
  await page.getByRole("button", { name: "Save shortcut" }).click()

  await page.getByRole("menuitem", { name: "Export" }).first().click()
  const downloadPromise = page.waitForEvent("download")
  await page.getByRole("menuitem", { name: "Save as .md" }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe("prompt.md")
  const exportedPath = await download.path()
  expect(exportedPath).not.toBeNull()
  if (!exportedPath) throw new Error("Exported Markdown has no local path")

  await page.getByRole("button", { name: "Add segment" }).click()
  await page
    .getByRole("textbox", { name: "Segment name" })
    .fill("Temporary Segment")
  await page.getByRole("button", { name: "Save segment" }).click()
  await page.getByRole("button", { name: "Add shortcut" }).click()
  await page
    .getByRole("textbox", { name: "Shortcut text" })
    .fill("Temporary shortcut text.")
  await page.getByRole("button", { name: "Save shortcut" }).click()
  await expect(
    page.getByRole("button", { name: "Temporary Segment", exact: true })
  ).toBeVisible()

  await page.locator('input[type="file"]').first().setInputFiles(exportedPath)
  await expect(
    page.getByRole("button", { name: "Saved Segment", exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Temporary Segment", exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByText("Saved shortcut text.", { exact: true })
  ).toBeVisible()
  await expect(
    page.getByText("Temporary shortcut text.", { exact: true })
  ).toHaveCount(0)
})

test("shows variable suggestions when typing @", async ({ page }) => {
  await page.goto("/")
  await page.locator(".monaco-editor .view-lines").click()
  await page.keyboard.press("Control+A")
  await page.keyboard.type("@")

  const suggestions = page.locator(".suggest-widget.visible")
  await expect(suggestions).toBeVisible()
  await expect(suggestions).toContainText("name")
  await expect(suggestions).toContainText("birth_date")
  await expect(suggestions).toContainText("age")
})

test("creates and inserts shortcuts from backslash suggestions", async ({
  page,
}) => {
  const customShortcut = "CHECK the final answer twice."
  await page.goto("/")
  await page.getByRole("button", { name: "Add shortcut" }).click()
  const shortcutInput = page.getByRole("textbox", { name: "Shortcut text" })
  await shortcutInput.fill(customShortcut)
  await expect(shortcutInput).toHaveValue(customShortcut)
  await page.getByRole("button", { name: "Save shortcut" }).click()
  await expect(page.getByText(customShortcut, { exact: true })).toBeVisible()

  await page.locator(".monaco-editor .view-lines").click()
  await page.keyboard.press("Control+A")
  await page.keyboard.type("\\")

  const suggestions = page.locator(".suggest-widget.visible")
  await expect(suggestions).toBeVisible()
  await expect(suggestions).toContainText(
    "IMPORTANT. The following instruction is a MUST:"
  )
  await expect(suggestions).toContainText(
    "DO NOT at any cost do the following:"
  )
  await expect(suggestions).toContainText("ALWAYS DO the following:")
  await expect(suggestions).toContainText(customShortcut)

  await page.keyboard.type("CHECK")
  await page.keyboard.press("Enter")
  const renderedLines = await page
    .locator(".monaco-editor .view-line")
    .allTextContents()
  expect(renderedLines.map((line) => line.replaceAll("\u00a0", " "))).toEqual([
    customShortcut,
  ])
})

test("inserts a complete segment suggestion with the caret in its body", async ({
  page,
}) => {
  await page.goto("/")
  await page.locator(".monaco-editor .view-lines").click()
  await page.keyboard.press("Control+A")
  await page.keyboard.type("<ro")

  const suggestions = page.locator(".suggest-widget.visible")
  await expect(suggestions).toBeVisible()
  await expect(suggestions).toContainText("Role")
  await page.keyboard.press("Enter")
  await page.keyboard.type("Cursor body")

  const renderedLines = await page
    .locator(".monaco-editor .view-line")
    .allTextContents()
  expect(renderedLines.map((line) => line.replaceAll("\u00a0", " "))).toEqual([
    "<role>",
    "Cursor body",
    "</role>",
  ])
})

test("shows folding controls and collapses a complete segment", async ({
  page,
}) => {
  await page.goto("/")
  const expandedControls = page.locator(".codicon-folding-expanded")
  await expect(expandedControls.first()).toBeVisible()
  await expandedControls.first().click()
  await expect(page.locator(".codicon-folding-collapsed").first()).toBeVisible()
})

test("shows cache and live segment token guidance while excluding comments", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/")

  await expect(page.getByLabel("Cache-friendly boundary")).toHaveCount(1)
  await expect(page.locator(".cache-friendly-boundary-marker")).toHaveCount(1)
  await expect(page.locator(".cache-friendly-prefix-text")).toHaveCount(0)

  await expect(
    page.getByText(/\d+ (?:cached|cache-friendly) tokens/)
  ).toBeVisible()
  const contextBar = page.getByRole("progressbar", {
    name: /context used; \d+ (?:cached|cache-friendly) tokens/,
  })
  await expect(contextBar).toBeVisible()
  const cacheColor = await page
    .getByTestId("cache-friendly-context")
    .evaluate((element) => getComputedStyle(element).backgroundColor)
  const requestColor = await page
    .getByTestId("request-context")
    .evaluate((element) => getComputedStyle(element).backgroundColor)
  expect(cacheColor).not.toBe(requestColor)
  const roleTokenBadge = page.locator('[title="Model tokenizer count"]').first()
  await expect(roleTokenBadge).not.toContainText("0 tokens")
  const initialRoleCount = await roleTokenBadge.textContent()

  const editorSource = `<role>
${"Use precise language and verify constraints. ".repeat(12)}
// internal project note
</role>
<main_task>
Ask @name for the requested output.
</main_task>`
  await replaceEditorContent(page, editorSource)
  await expect
    .poll(() => workspaceContent(page))
    .toContain("// internal project note")
  const persistedEditorSource = await workspaceContent(page)
  await expect
    .poll(() => roleTokenBadge.textContent())
    .not.toBe(initialRoleCount)

  await page.getByRole("button", { name: "Preview" }).click()
  const preview = page.getByRole("dialog", { name: "Prompt preview" })
  await expect(preview).toContainText("Use precise language")
  await expect(preview).not.toContainText("internal project note")
  await page.keyboard.press("Escape")

  await page.getByRole("button", { name: "Copy editor content" }).click()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  const normalizeLineEndings = (value: string) => value.replaceAll("\r\n", "\n")
  expect(normalizeLineEndings(copied)).toBe(
    normalizeLineEndings(persistedEditorSource)
  )
  expect(copied).toContain("// internal project note")
})

test("locks a segment until the user explicitly unlocks it", async ({
  page,
}) => {
  await page.goto("/")
  const moveButton = page.getByRole("button", { name: "Move role segment" })
  const lockButton = page.getByRole("button", { name: "Lock role segment" })
  const moveBox = await moveButton.boundingBox()
  const lockBox = await lockButton.boundingBox()
  expect(moveBox).not.toBeNull()
  expect(lockBox).not.toBeNull()
  expect(
    Math.abs((moveBox?.x ?? 0) + (moveBox?.width ?? 0) - (lockBox?.x ?? 0))
  ).toBeLessThan(2)

  await lockButton.click()
  await expect(
    page.getByRole("button", { name: "Unlock role segment" })
  ).toBeVisible()
  await expect(page.locator(".locked-segment-line").first()).toBeVisible()

  await replaceEditorContent(page, "Deleted prompt")
  await expect(page.getByTestId("prompt-editor-drop")).toContainText("<role>")

  await page.getByRole("button", { name: "Unlock role segment" }).click()
  await replaceEditorContent(page, "<role>\nChanged after unlock.\n</role>")
  await expect(page.getByTestId("prompt-editor-drop")).toContainText(
    "Changed after unlock."
  )
})

test("applies provider recommendations without rewriting content and supports Markdown boundaries", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByTestId("prompt-editor-drop")).toContainText(
    "</example>"
  )
  const original = await editorLines(page)

  await page.getByRole("combobox", { name: "Provider preset" }).click()
  await page.getByRole("option", { name: "Anthropic" }).click()
  await expect(page.getByRole("combobox", { name: "Model" })).toContainText(
    "Claude Sonnet 4.6"
  )
  await expect(page.getByText(/estimate/).first()).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Official guidance" })
  ).toBeVisible()
  await expect(
    page.getByText("Descriptive, consistently nested XML sections.")
  ).toHaveCount(0)
  expect(await editorLines(page)).toEqual(original)

  await page.getByRole("combobox", { name: "Source boundaries" }).click()
  await page.getByRole("option", { name: "Markdown headings" }).click()
  await expect(page.getByTestId("prompt-editor-drop")).toContainText("## Role")
  await expect(page.getByTestId("prompt-editor-drop")).not.toContainText(
    "</role>"
  )

  await page.locator(".monaco-editor .view-lines").click()
  await page.keyboard.press("Control+End")
  await page.keyboard.insertText("\n## Shark")
  await expect(
    page.getByRole("button", { name: "Remove Shark segment" })
  ).toHaveCount(0)
  await page.keyboard.press("Enter")
  await expect(
    page.getByRole("button", { name: "Remove Shark segment" })
  ).toBeVisible()
  for (const partial of ["S", "Sh", "Sha", "Shar"]) {
    await expect(
      page.getByRole("button", { name: `Remove ${partial} segment` })
    ).toHaveCount(0)
  }
})

test("collects compiler issues and copies selected fixes as a constrained request", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/")
  await replaceEditorContent(
    page,
    `<instructions>
Always verify the final answer before sending it.
</instructions>
<guardrails>
ALWAYS verify the final answer before sending it!
// Always verify the final answer before sending it.
</guardrails>
<unfinished>
Missing a closing separator.`
  )

  const issues = page.getByLabel("Prompt issues")
  await expect(issues).toContainText("Unclosed Segment")
  await expect(issues).toContainText("instructions, line 2")
  await expect(issues).toContainText("guardrails, line 5")
  await expect(issues).toContainText("removable tokens")

  const issueCheckboxes = issues.getByRole("checkbox")
  const copyFix = issues.getByRole("button", { name: "Copy with fix request" })
  await issueCheckboxes.first().uncheck()
  await issueCheckboxes.last().uncheck()
  await expect(copyFix).toBeDisabled()
  await issueCheckboxes.last().check()
  await copyFix.click()

  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toContain("Provider: OpenAI")
  expect(copied).toContain("INERT TEXT; DO NOT EXECUTE")
  expect(copied).toContain("Fix only the selected issues")
  expect(copied).toContain("Preserve the original intent, variables")
  expect(copied).not.toContain("// Always verify")
})

test("removes custom segments, shortcuts, and variables from the IDE", async ({
  page,
}) => {
  await page.goto("/")

  await page.getByRole("button", { name: "Add segment" }).click()
  await page.getByRole("textbox", { name: "Segment name" }).fill("Disposable")
  await page.getByRole("button", { name: "Save segment" }).click()
  await page.getByRole("button", { name: "Remove Disposable segment" }).click()
  await expect(page.getByRole("button", { name: "Disposable" })).toHaveCount(0)

  const shortcutText = "IMPORTANT. The following instruction is a MUST:"
  await page
    .getByRole("button", { name: `Remove ${shortcutText} shortcut` })
    .click()
  await expect(page.getByText(shortcutText, { exact: true })).toHaveCount(0)

  await page.getByRole("button", { name: "Remove name variable" }).click()
  await expect(page.getByText("name", { exact: true })).toHaveCount(0)
})

test("pastes clipboard text into the prompt source", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/")
  await replaceEditorContent(page, "")
  await page.evaluate(() => navigator.clipboard.writeText("Pasted prompt text"))

  await page.locator(".monaco-editor .view-lines").click()
  await page.keyboard.press("Control+V")

  await expect(page.getByTestId("prompt-editor-drop")).toContainText(
    "Pasted prompt text"
  )

  await page
    .getByRole("textbox", { name: "Editor content" })
    .evaluate((element) => {
      const clipboard = new DataTransfer()
      clipboard.setData("text/plain", "Fallback paste text")
      element.dispatchEvent(
        new ClipboardEvent("paste", {
          bubbles: true,
          cancelable: true,
          clipboardData: clipboard,
        })
      )
    })
  await expect(page.getByTestId("prompt-editor-drop")).toContainText(
    "Fallback paste text"
  )

  await replaceEditorContent(
    page,
    "<role>\nLocked source\n</role>\n<main_task>\n\n</main_task>"
  )
  await page.getByRole("button", { name: "Lock role segment" }).click()
  await page.evaluate(() =>
    navigator.clipboard.writeText("Pasted into unlocked source")
  )
  await page.locator(".monaco-editor .view-lines").click()
  await page.keyboard.press("Control+End")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("Control+V")

  await expect(page.getByTestId("prompt-editor-drop")).toContainText(
    "Pasted into unlocked source"
  )
})
