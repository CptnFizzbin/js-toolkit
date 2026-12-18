import { defineConfig } from "tsdown"

export default defineConfig({
  entry: [
    "./src/index.ts",
    { "test-utils": "./test-utils/index.ts" },
  ],
  outDir: "./dist",
  clean: true,
  sourcemap: true,
  unbundle: true,
  format: ["esm", "cjs"],
  deps: {
    neverBundle: true,
  },
})
