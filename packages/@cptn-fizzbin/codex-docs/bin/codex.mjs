#!/usr/bin/env node
import { existsSync } from "node:fs"
import { fileURLToPath, URL } from "node:url"

const source = new URL("../src/cli.ts", import.meta.url)

// In this repository the CLI runs from source; the published package only ships dist.
if (existsSync(source)) {
  const { tsImport } = await import("tsx/esm/api")
  await tsImport(source.href, {
    parentURL: import.meta.url,
    tsconfig: fileURLToPath(new URL("../tsconfig.json", import.meta.url)),
  })
} else {
  await import(new URL("../dist/cli.mjs", import.meta.url).href)
}
