---
order: 4
---

# React pages

A `.tsx` or `.jsx` file in the content directory is a page too. Use one when a
page is mostly layout or interaction, such as a home page or a playground. For
prose with a few components in it, use [MDX](mdx.mdx).

## Define a page

The file must default export a page made with `createPage`:

```tsx
import { createPage, Hero } from "@cptn-fizzbin/codex-docs/ui"

export default createPage({
  config: { title: "Playground", order: 2 },
  render: ({ title }) => <Hero title={title} tagline="Try it out" />,
})
```

`config` takes the same keys as markdown
[front matter](writing-pages.md#front-matter).

`render` receives these props:

| Prop    | Value                                                     |
|---------|-----------------------------------------------------------|
| `title` | The page's title                                          |
| `route` | The page's route, such as `/guides/demo`                  |
| `base`  | The path the site is hosted under, with both slashes      |

Build links to other pages from `base`, since they are not rewritten:

```tsx
render: ({ base }) => <a href={`${base}guides/setup/`}>Setup</a>
```

## Rendering and hydration

A page is rendered to HTML when the site is built and hydrated in the browser,
so event handlers work.

- Put hooks in a component that `render` returns, which also satisfies the
  rules-of-hooks lint.
- Do not touch `window` or `document` while rendering. Use `useEffect`.

## Headings and search

Give a heading an `id` to list it under "On this page". The text the page
renders at build time is added to the search index.

```tsx
<h2 id="usage">Usage</h2>
```

## Helper files

Files and folders that start with `_` are helpers, not pages, so a page can
import from `_parts/table.tsx`. Test and story files are skipped.
