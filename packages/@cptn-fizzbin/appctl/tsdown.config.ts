import { defineConfig } from "tsdown"

export default defineConfig({
  entry: {
    index: "./src/index.ts",
  },
  outDir: "./dist",
  clean: true,
  sourcemap: true,
  unbundle: true,
  format: ["esm", "cjs"],
  deps: {
    neverBundle: true,
  },
})
