---
title: Command line and code
navLabel: CLI and code
order: 9
---

# Command line and code

## Commands

```bash
codex build [content-directory] [options]
codex serve [content-directory] [options]
```

| Option            | Meaning                                                  |
|-------------------|----------------------------------------------------------|
| `-c`, `--config`  | Config file. Defaults to `docs.config.yaml`.             |
| `-p`, `--port`    | Port for `serve`. Defaults to `server.port`, then 4321.  |
| `-h`, `--help`    | Show the usage.                                          |

A content directory on the command line replaces `paths["/"]`. When you give
one, the config file is optional:

```bash
codex build docs          # no config file needed
codex build -c site.yaml  # another config file
codex serve -p 8080
```

## The dev server

`codex serve` builds the site, serves it, and rebuilds and reloads the browser
when the config file or a page changes. That includes markdown that `nav` takes
from outside the content directory.

Restart it after changing `server` settings. It does not watch source files that
your pages import from outside the content directory.

## Use it from code

```ts
import { buildDocs, loadDocsConfig } from "@cptn-fizzbin/codex-docs"

const config = await loadDocsConfig({ configFile: "docs.config.yaml" })
const { pages, warnings } = await buildDocs(config)
```

Fail a CI job on broken links by checking `warnings`:

```ts
if (warnings.length > 0) throw new Error(warnings.join("\n"))
```

