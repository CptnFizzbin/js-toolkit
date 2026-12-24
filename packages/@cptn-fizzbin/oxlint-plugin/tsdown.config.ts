import { defineConfig } from "tsdown"

export default defineConfig({
  entry: ["src/index.ts", "src/plugin.ts", "src/pathAliasesPlugin.ts", "src/stylisticPlugin.ts", "src/perfectionistPlugin.ts", "src/packageJsonConfig.ts"],
  outDir: "./dist",
  clean: true,
  sourcemap: true,
  unbundle: true,
  format: ["esm", "cjs"],
  deps: {
    neverBundle: true,
  },
})
