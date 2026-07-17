import path from "node:path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: {
      "@pim/core": path.resolve(__dirname, "./packages/core/src/index.ts"),
      "@pim/editor": path.resolve(__dirname, "./packages/editor/src"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./packages/editor/src/test/setup.ts"],
    include: ["packages/**/*.test.{ts,tsx}"],
  },
})
