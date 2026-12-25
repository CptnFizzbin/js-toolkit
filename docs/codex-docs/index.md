# Codex Docs

`@cptn-fizzbin/codex-docs` is a static documentation site generator. It turns
markdown, MDX and React files into a site with an art deco theme, and builds API
reference pages from [API Extractor](https://api-extractor.com/) models. This
site is built with it.

## What you get

- Pages written in [markdown](writing-pages.md), [MDX](mdx.mdx) or
  [React](react-pages.md).
- [Navigation](navigation.md) from your folder layout, a config file, or both.
- [API reference pages](api-reference.md) from your packages' `api.json` files.
- Search, light and dark modes, syntax highlighting, an "On this page" list and
  previous and next links.
- A [dev server](cli.md) that rebuilds and reloads as you write.
- [Plain static files](deploying.md) to host anywhere.

## Where to start

Follow [Getting started](getting-started.md) to build a first site. After that,
[Configuration](configuration.md) lists every setting, and
[UI components](components.mdx) shows the parts you can use in your own pages.

## Requirements

- Node `^22.24.0`, `^24.22.1` or `>=26.12.1`.
- React 19, MUI and Emotion, installed in your project as peer dependencies.
