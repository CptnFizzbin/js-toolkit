---
order: 1
---

# Getting started

## Install

```bash
yarn add -D @cptn-fizzbin/codex-docs react react-dom @mui/material @emotion/react @emotion/styled
```

## Write a page

Create `docs/index.md`. An `index.md` or `README.md` is the page for its folder,
so this one is the home page.

```markdown
# My Project

Welcome. Read [the setup guide](guides/setup.md).
```

Then create `docs/guides/setup.md`:

```markdown
# Setup

## Install

Run the installer.
```

## Start the dev server

```bash
yarn codex serve docs
```

Open the address it prints, `http://localhost:4321/` by default. The sidebar
comes from your folders, and saving a file reloads the page.

## Add a config file

Create `docs.config.yaml` next to the `docs` folder to name the site and choose
what the navigation shows:

```yaml
title: My Project
description: What it does, in one line

nav:
  - page: index.md
    label: Home
  - directory: guides
    label: Guides
```

With a config file in place, the commands need no arguments:

```bash
yarn codex serve
```

## Build the site

```bash
yarn codex build
```

The site is written to `build/docs`. See [Deploying](deploying.md) to publish
it.
