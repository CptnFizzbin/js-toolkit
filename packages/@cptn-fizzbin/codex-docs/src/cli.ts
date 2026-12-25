#!/usr/bin/env node
import { parseArgs } from "node:util"

import { buildDocs } from "./build.ts"
import { loadDocsConfig } from "./config.ts"
import { log, warn } from "./log.ts"
import { serveDocs } from "./serve.ts"

const USAGE = `Usage: codex <build|serve> [content-directory] [options]

  -c, --config <file>  Config file (default: docs.config.yaml)
  -p, --port <number>  Port for "serve" (default: server.port, or 4321)`

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    config: { type: "string", short: "c" },
    port: { type: "string", short: "p" },
    help: { type: "boolean", short: "h" },
  },
})

const [command, content] = positionals
const options = { configFile: values.config, content }

if (values.help || (command !== "build" && command !== "serve")) {
  log(USAGE)
  process.exitCode = values.help ? 0 : 1
} else if (command === "serve") {
  await serveDocs(options, values.port === undefined ? undefined : Number(values.port))
} else {
  const config = await loadDocsConfig(options)
  const result = await buildDocs(config)
  result.warnings.forEach((warning) => warn(`warning: ${warning}`))
  log(`Built ${result.pages} pages in ${config.outDir}`)
}
