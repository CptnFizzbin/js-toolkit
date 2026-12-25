# Codex Docs

`@cptn-fizzbin/codex-docs` is a small static documentation site generator. It renders markdown with React and
MUI in an art deco theme, and builds API reference pages from
[API Extractor](https://api-extractor.com/) `api.json` models. This site is
built with it.

## Installation

```bash
yarn add -D @cptn-fizzbin/codex-docs react react-dom @mui/material @emotion/react @emotion/styled
```

## Usage

```bash
codex build            # uses ./docs.config.yaml
codex serve            # serve on http://localhost:4321 and rebuild on change
codex serve -p 8080    # overrides server.port
codex build docs       # no config file: navigation comes from the folders
codex build -c site.yaml
```

In this repository, `yarn docs:build` generates the API models and builds the
site into `build/docs`; `yarn docs:serve` serves it.

## Configuration

`docs.config.yaml` is loaded with [Configly](configly.md). Relative paths are
resolved against its directory.

```yaml
title: My Project
base: /my-project/        # path the site is hosted under
paths:                    # path prefixes and the directories they stand for
  "/": ./docs/            # the markdown directory (default: docs)
  "~package/": ./packages/
outDir: build/docs        # emptied on every build
exclude: ["drafts/**"]
server:                   # used by "codex serve"
  port: 4321
  host: localhost         # 0.0.0.0 to accept connections from other machines

header:
  links:
    - { label: GitHub, href: "https://github.com/me/my-project" }
footer:                   # shown as "MIT · My Name"
  license: MIT
  copyright: My Name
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
    - "~package/*/package.api.json"
```

Without `nav`, the whole content directory is used. A plain string is shorthand
for a `page` (ending in `.md`, `.mdx`, `.tsx` or `.jsx`) or a `directory`.

## Path prefixes

Each key of `paths` is a prefix, ending in `/`, for a directory. `nav` entries
and `api.models` patterns that start with one are read from that directory; the
longest matching prefix wins. `/` is the content directory, which is also where
`nav` entries without a prefix are looked up. Prefixes do not apply to links
inside markdown.

## Markdown outside the content directory

A `page` or `directory` in `nav` may point outside the content directory, so a
file such as a package's README can be published where it is. Use a prefix from
`paths`, or a path relative to the content directory:

```yaml
nav:
  - page: ~package/json/README.md         # published at /json
    label: JSON
```

A `README.md` or `index.md` listed this way takes its folder's name as its URL.
Only markdown can come from outside: component pages must be in the content
directory. Images such a page refers to are copied, if they are inside the
project.

## Front matter

```yaml
---
name: getting-started     # URL segment
title: Getting started    # heading and browser title
navLabel: Start here      # sidebar label
path: /start              # full route; replaces the name and folder
order: 1                  # position within a directory
sidebar: false            # hide the navigation sidebar on this page
---
```

On a directory's `index.md`, `name` and `path` move the whole directory.

## MDX pages

A `.mdx` file in the content directory is a page written in
[MDX](https://mdxjs.com/): markdown that can import and render React
components. It takes the same front matter as markdown, and its headings,
tables, code blocks and relative links behave the same way.

```mdx
---
title: Playground
---

import { Sunburst } from "@cptn-fizzbin/codex-docs/ui"

# Playground

<Sunburst />

See [the guide](guide.md).
```

- Like component pages, MDX pages are rendered at build time and hydrated in the
  browser, and must be inside the content directory.
- Files starting with `_`, such as `_note.mdx`, are partials to import from
  other pages. Relative links in a partial are only resolved if the page passes
  its components on: `<Note components={props.components} />`.
- Links and images written as HTML or JSX (`<a href>`, `<img src>`) are not
  rewritten. Import images instead: `import logo from "./logo.png"`.

## Component pages

A `.tsx` or `.jsx` file in the content directory is a page too. It must default
export a page made with `createPage`: `config` takes the same keys as markdown
front matter, and `render` receives the page's `title`, `route` and `base`.

```tsx
import { createPage, Hero } from "@cptn-fizzbin/codex-docs/ui"

export default createPage({
  config: { title: "Playground", order: 2 },
  render: ({ title }) => <Hero title={title} tagline="Try it out" />,
})
```

- The component is rendered to HTML at build time and hydrated in the browser,
  so event handlers work. Put hooks in a component
  that `render` returns, which also keeps the rules-of-hooks lint happy. Do not touch `window` or `document` while
  rendering; use `useEffect`.
- Files and folders starting with `_` are helpers, not pages. Test and story
  files are skipped.
- Give headings an `id` to list them under "On this page".

### UI components

`@cptn-fizzbin/codex-docs/ui` exports `createPage` and the parts the site is
built from: `Hero`,
`Prose`, `Divider`, `Sunburst`, `Pager`, `Search`, `Sidebar`, `ModeToggle`,
`createDecoTheme` and the font stacks. Any MUI component works too, and picks up
the site theme.

The site's icons come from [Remix Icon](https://remixicon.com/). To use them in
a component page, add `@remixicon/react` to your project:

```tsx
import { RiCodeSSlashLine } from "@remixicon/react"
```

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
