---
order: 8
---

# API reference pages

Codex Docs can turn [API Extractor](https://api-extractor.com/) models into
reference pages, one for each package, plus an index.

## Generate the models

In each package's `api-extractor.json`, turn on the doc model:

```json
{
  "docModel": {
    "enabled": true,
    "apiJsonFilePath": "<projectFolder>/package.api.json"
  }
}
```

Then run API Extractor after building the package:

```bash
yarn api-extractor run --local
```

## Point the site at them

```yaml
api:
  label: API Reference     # default
  path: /api               # default
  models:                  # globs, relative to the config file
    - "packages/*/package.api.json"
```

The build fails if no file matches, so generate the models first.

Each package is published under `path` by its name without the scope:
`@me/json` is at `/api/json/`. The pages show what the package exports, with
signatures and the text of your TSDoc comments.

## Place the section

The reference is added at the end of the sidebar. To put it elsewhere, list it in
`nav`:

```yaml
nav:
  - index.md
  - api: true
  - directory: guides
```

:::note
These pages are generated, so they have no [edit link](configuration.md#edit-links).
:::
