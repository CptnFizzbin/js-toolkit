---
order: 7
---

# Configuration

Settings live in `docs.config.yaml`. Every one is optional. Relative paths are
resolved against the file's folder, and an unknown key is an error.

## A complete example

```yaml
title: My Project
description: What it does, in one line
base: /my-project/
paths:
  "/": ./docs/
  "~package/": ./packages/
outDir: build/docs
exclude: ["drafts/**"]

server:
  port: 4321
  host: localhost

header:
  links:
    - { label: GitHub, href: "https://github.com/me/my-project" }
footer:
  license: MIT
  copyright: My Name
hero:
  title: My Project
  tagline: Do one thing well
  actions:
    - { label: Start, href: /my-project/guides/ }
theme:
  defaultMode: system
  primary: "#d4af55"
  secondary: "#4fb3a5"

nav:
  - index.md
  - directory: guides

api:
  label: API Reference
  path: /api
  models:
    - "~package/*/package.api.json"
```

## Site

| Key           | Default           | Meaning                                        |
|---------------|-------------------|------------------------------------------------|
| `title`       | `Documentation`   | Shown in the header and browser title          |
| `description` | empty             | A description of the site                      |
| `base`        | `/`               | The path the site is hosted under              |

## Files

| Key       | Default              | Meaning                                                    |
|-----------|----------------------|------------------------------------------------------------|
| `paths`   | `"/": docs`          | [Path prefixes](navigation.md#path-prefixes)               |
| `outDir`  | `build/docs`         | Where the site is written. Emptied on each build.          |
| `exclude` | none                 | Globs, relative to the content directory, to leave out     |

`outDir` must not contain the project or the content directory, or be inside the
content directory.

## Server

Used by `codex serve`.

| Key           | Default     | Meaning                                                      |
|---------------|-------------|--------------------------------------------------------------|
| `server.port` | `4321`      | Port to listen on. `-p` overrides it.                        |
| `server.host` | `localhost` | Use `0.0.0.0` to accept connections from other machines.     |

## Header, footer and hero

- `header.links` is a list of `label` and `href`. A GitHub link gets its icon.
- `footer.license` and `footer.copyright` are shown together, separated by a dot.
- `hero` puts a [banner](components.mdx#hero) on the home page. `tagline` is
  required, `title` defaults to the site's title, and `actions` is a list of
  `label` and `href`. Write each `href` in full, including `base`.

## Theme

| Key                 | Default  | Meaning                            |
|---------------------|----------|------------------------------------|
| `theme.defaultMode` | `system` | `light`, `dark` or `system`        |
| `theme.primary`     | gold     | Primary colour, used in both modes |
| `theme.secondary`   | teal     | Secondary colour, used in both modes |

## Navigation and API

`nav` is described in [Navigation](navigation.md), and `api` in
[API reference pages](api-reference.md).

## Environment variables

The file is loaded with [Configly](../configly.md), so values can come from the
environment:

```yaml
base: ${DOCS_BASE:-/}
server:
  port: ${DOCS_PORT:-4321}
```
