import { expect, test } from "@playwright/test"

test("renders the workspace and creates a custom segment", async ({ page }) => {
  await page.goto("/")
  await expect(
    page.getByRole("heading", { name: "Prompt Editor" })
  ).toBeVisible()
  await expect(page.getByRole("region", { name: "Segments" })).toBeVisible()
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

  await page.getByRole("button", { name: "Add segment" }).click()
  await page
    .getByRole("textbox", { name: "Segment name" })
    .fill("Audience Profile")
  await page.getByRole("button", { name: "Save segment" }).click()
  await expect(
    page.getByRole("button", { name: "Audience Profile" })
  ).toBeVisible()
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
    page.getByRole("button", { name: "Temporary Segment" })
  ).toBeVisible()

  await page.locator('input[type="file"]').first().setInputFiles(exportedPath)
  await expect(
    page.getByRole("button", { name: "Saved Segment" })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Temporary Segment" })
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
