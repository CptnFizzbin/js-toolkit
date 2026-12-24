# @cptn-fizzbin/codeco-docs

A small static documentation site generator. It renders markdown with React and
MUI in an art deco theme, and builds API reference pages from
[API Extractor](https://api-extractor.com/) `api.json` models. This site is
built with it.

## Usage

```bash
codeco-docs build            # uses ./docs.config.yaml
codeco-docs dev              # serve on http://localhost:4321 and rebuild on change
codeco-docs build docs       # no config file: navigation comes from the folders
codeco-docs build -c site.yaml
```

In this repository, `yarn docs:build` generates the API models and builds the
site into `build/docs`; `yarn docs:dev` serves it.

## Configuration

`docs.config.yaml` is loaded with [Configly](configly.md). Relative paths are
resolved against its directory.

```yaml
title: My Project
base: /my-project/        # path the site is hosted under
content: docs             # markdown directory
outDir: build/docs        # emptied on every build
exclude: ["drafts/**"]

header:
  links:
    - { label: GitHub, href: "https://github.com/me/my-project" }
footer:
  text: My Project
hero:                     # banner on the home page
  tagline: Do one thing well
  actions:
    - { label: Start, href: /my-project/guides/ }
theme:
  defaultMode: system     # light, dark or system
  primary: "#d4af55"

nav:
  - page: index.md
    label: Home
  - label: Guides         # a group, published under /guides
    items:
      - directory: guides
      - page: faq.md
        path: /help       # publish at another route
  - { label: Blog, href: "https://example.com" }
  - api: true             # where the API reference goes

api:
  label: API Reference
  path: /api
  models:
    - "packages/*/node_modules/.tmp/api-extractor/*.api.json"
```

Without `nav`, the whole content directory is used. A plain string is shorthand
for a `page` (ending in `.md`) or a `directory`.

## Front matter

```yaml
---
name: getting-started     # URL segment
title: Getting started    # heading and browser title
navLabel: Start here      # sidebar label
path: /start              # full route; replaces the name and folder
order: 1                  # position within a directory
---
```

On a directory's `index.md`, `name` and `path` move the whole directory.

## Resolution order

For routes, titles and labels, front matter wins over `docs.config.yaml`, which
wins over the folder structure.

| Value | Folder structure fallback                      |
|-------|------------------------------------------------|
| Route | The file's path; `index.md` takes the folder's |
| Title | First `#` heading, then the file name          |
| Label | The title                                      |

Items listed in `nav` keep their order. Pages found in a `directory` are sorted
by `order`, then `index.md`, then file name. A page listed with `page` is left
out of any `directory` that would also include it.
