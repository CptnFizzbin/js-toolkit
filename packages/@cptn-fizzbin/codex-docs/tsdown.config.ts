import { defineConfig } from "tsdown"

export default defineConfig({
  // The CLI and the browser entry are loaded by path, not imported by the index.
  entry: ["src/index.ts", "src/ui.ts", "src/cli.ts", "src/client.tsx", "src/mdxPage.tsx"],
  outDir: "./dist",
  clean: true,
  sourcemap: true,
  unbundle: true,
  format: ["esm"],
  deps: {
    neverBundle: true,
  },
})
