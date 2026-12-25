import { defineConfig } from "tsdown"

export default defineConfig({
  outDir: "./dist",
  clean: true,
  sourcemap: true,
  unbundle: true,
  format: ["esm"],
  deps: {
    neverBundle: true,
  },
})
