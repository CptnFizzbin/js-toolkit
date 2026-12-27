---
order: 10
---

# Deploying

`codex build` writes a static site to `outDir`. Any static file host can serve
it.

| Output            | Contents                              |
|-------------------|---------------------------------------|
| `*/index.html`    | One file for each page                |
| `assets/`         | Scripts, styles and fonts             |
| `_files/`         | The favicon and images pages refer to |
| `search.json`     | The search index                      |
| `404.html`        | The page for unknown URLs             |

The files of [`staticDir`](configuration.md#static-files) are copied to the root
too. For a custom domain on GitHub Pages, for example, put a `CNAME` file there.

If no page is at `/`, a home page listing every page is generated.

## Host under a path

Set `base` when the site is not at the root of its domain. A GitHub Pages
project site, for example, is under the repository's name:

```yaml
base: /my-project/
```

## GitHub Pages

A workflow that builds and publishes the site. `configure-pages` reports the
path the site is served under, which the config file reads:

```yaml
# docs.config.yaml
base: ${DOCS_BASE:-/}
```

```yaml
# .github/workflows/docs.yml
name: Docs
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: github-pages
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
      - run: npm install -g corepack && corepack enable
      - run: yarn install --immutable
      - id: pages
        uses: actions/configure-pages@v6
      - run: yarn codex build
        env:
          DOCS_BASE: ${{ steps.pages.outputs.base_path }}
      - uses: actions/upload-pages-artifact@v5
        with:
          path: build/docs
      - uses: actions/deploy-pages@v5
```

Enable Pages for the repository with "GitHub Actions" as its source.
