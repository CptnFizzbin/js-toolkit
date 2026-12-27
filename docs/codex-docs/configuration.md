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
    - label: More
      items:
        - { label: Changelog, href: /my-project/changelog/ }
banner:
  id: v2
  text: Version 2 is out
editUrl: https://github.com/me/my-project/edit/main/
favicon: ./favicon.svg
staticDir: ./static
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
  secondary: "#4fb3a5"
  light:
    primary: "#7a5a12"
  dark:
    primary: "#d4af55"
    background: { default: "#000000" }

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
| `favicon`     | none              | An icon file, linked from every page           |

## Files

| Key       | Default              | Meaning                                                    |
|-----------|----------------------|------------------------------------------------------------|
| `paths`   | `"/": docs`          | [Path prefixes](navigation.md#path-prefixes)               |
| `outDir`  | `build/docs`         | Where the site is written. Emptied on each build.          |
| `exclude` | none                 | Globs, relative to the content directory, to leave out     |
| `staticDir` | none               | A directory [copied to the site as it is](#static-files)   |

`outDir` must not contain the project or the content directory, or be inside the
content directory.

### Static files

Everything in `staticDir`, dotfiles included, is copied to the root of the site.
Use it for files such as `CNAME`, `robots.txt` or `.well-known/`. A file that
has the same path as a generated one, such as `index.html`, is replaced, and the
build warns about it.

## Server

Used by `codex serve`.

| Key           | Default     | Meaning                                                      |
|---------------|-------------|--------------------------------------------------------------|
| `server.port` | `4321`      | Port to listen on. `-p` overrides it.                        |
| `server.host` | `localhost` | Use `0.0.0.0` to accept connections from other machines.     |

## Header, footer and hero

- `header.links` is a list of [links and groups](#header-links).
- `footer.license` and `footer.copyright` are shown together, separated by a dot.
- `hero` puts a [banner](components.mdx#hero) on the home page. `tagline` is
  required, `title` defaults to the site's title, and `actions` is a list of
  `label` and `href`.

### Header links

An entry is a link, with `label` and `href`, or a group shown as a dropdown,
with `label` and `items`. `items` is a list of links; groups do not nest. A
GitHub link gets its icon. On narrow screens the links move into the menu.

```yaml
header:
  links:
    - { label: GitHub, href: "https://github.com/me/my-project" }
    - label: Guides
      items:
        - { label: Start, href: /my-project/start/ }
        - { label: Deploy, href: /my-project/deploy/ }
```

Header and hero links are published as written, so write each local `href` in
full, including `base`. The build warns about one that leads nowhere.

## Announcement banner

`banner` shows a line of text above every page, with a button to dismiss it.

| Key           | Meaning                                                    |
|---------------|------------------------------------------------------------|
| `banner.id`   | Names the announcement. Required.                          |
| `banner.text` | The announcement, as plain text. Required.                 |

A dismissed banner stays hidden, in that browser, for as long as `id` is the
same. Change `id` to show a new announcement to everyone.

## Edit links

With `editUrl`, each page gets an "Edit this page" link. Set it to the web
editor's address for the folder that holds the config file:

```yaml
editUrl: https://github.com/me/my-project/edit/main/
```

The source file's path, relative to that folder, is resolved against it. A page
from outside the content directory links to its own file. If the config file is
in a subfolder, end the URL with that folder, such as `.../edit/main/website/`.

:::note
Generated [API pages](api-reference.md) have no source file, so they have no
edit link.
:::

## Theme

| Key                 | Default  | Meaning                              |
|---------------------|----------|--------------------------------------|
| `theme.defaultMode` | `system` | `light`, `dark` or `system`          |
| `theme.primary`     | gold     | Primary colour, used in both modes   |
| `theme.secondary`   | teal     | Secondary colour, used in both modes |
| `theme.light`       | none     | Colours of light mode                |
| `theme.dark`        | none     | Colours of dark mode                 |

`light` and `dark` take these keys, all optional. A mode's own colour wins over
`theme.primary` or `theme.secondary`, and anything left out keeps its default.

```yaml
theme:
  light:
    primary: "#7a5a12"
    secondary: "#0f5c55"
    background: { default: "#f7f1e1", paper: "#fffaed" }
    text: { primary: "#1b1a17", secondary: "#55503f" }
    divider: "rgba(122, 90, 18, 0.4)"
```

Write colours as hex, `rgb()` or `hsl()`.

## Navigation and API

`nav` is described in [Navigation](navigation.md), and `api` in
[API reference pages](api-reference.md).

## Environment variables

The file is loaded with [Configly](../configly/index.md), so values can come from the
environment:

```yaml
base: ${DOCS_BASE:-/}
server:
  port: ${DOCS_PORT:-4321}
```
