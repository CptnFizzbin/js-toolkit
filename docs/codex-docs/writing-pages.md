---
order: 2
---

# Writing pages

Every `.md` file in the content directory is a page. The content directory is
`docs` unless [`paths`](configuration.md) says otherwise.

## Front matter

A page can start with a YAML block that sets how it is listed. Every key is
optional, and keys not listed here are ignored.

```yaml
---
name: getting-started     # URL segment
title: Getting started    # heading and browser title
navLabel: Start here      # sidebar label
path: /start              # full route; replaces the name and folder
order: 1                  # position within a directory
sidebar: false            # no sidebar: the navigation opens in a drawer
breadcrumbs: true         # show the page's sections above it
---
```

A `title` replaces the text of the first `#` heading. On a folder's `index.md`,
`name`, `path` and `navLabel` apply to the whole folder.

See [Navigation](navigation.md) for how these combine with the config file.

## Breadcrumbs

A page with `breadcrumbs: true` shows its place in the navigation above its
content, from the top section down to the page. Sections that have a page are
links. A React page sets `breadcrumbs` in its `config`.

## Headings

The first `#` heading is the page's title. A page without one gets a heading
made from its title.

`##` and `###` headings are listed under "On this page". Each heading gets an
anchor from its text: `## Set it up` becomes `#set-it-up`, and a second heading
with the same text becomes `#set-it-up-1`.

## Diagrams

A fenced `mermaid` block is drawn as a [Mermaid](https://mermaid.js.org/)
diagram in markdown pages. It is drawn in the browser, so without scripts the
page shows its source.

````markdown
```mermaid
flowchart LR
  write[Write] --> build[Build] --> publish[Publish]
```
````

## Links

Link to another page by the path of its file, relative to the current file.
Codex Docs turns it into the page's URL.

```markdown
[Setup](setup.md)
[A section of setup](../guides/setup.md#install)
```

- Links that start with `/` are taken from the site's `base`. They can point
  at a page (`/guides/setup/`), a [static file](configuration.md#static-files)
  or an image.
- Links with a scheme, such as `https:`, are left as written and not checked.

### Broken links

The build warns about these, and still succeeds:

- a relative link to a file that is not a published page;
- a link that starts with `/` and matches no page or file of the site;
- an `#anchor` that the target page has no `id` for, on this page or another;
- a broken link in the [header or hero](configuration.md#header-links).

Links in HTML written in a page are only checked when they are `#anchors`.

## Images

Put images in the content directory and use relative paths. Only images that a
page refers to are copied to the site.

```markdown
![The architecture](images/architecture.svg)
```

## Admonitions

An admonition sets a block apart. There are five types: `note`, `tip`, `info`,
`warning` and `danger`.

```markdown
:::tip
Each type has its own colour.
:::

:::warning[Back up first]
A title in brackets replaces the default one. It may use **markdown**.
:::
```

:::tip
Each type has its own colour.
:::

:::warning[Back up first]
A title in brackets replaces the default one. It may use **markdown**.
:::

To put one inside another, give the outer one a longer fence:

```markdown
::::note
Outer.

:::danger
Inner.
:::
::::
```

::::note
Outer.

:::danger
Inner.
:::
::::

A line of colons closes a block even inside a code block, so use a longer fence
around an example that contains one. They work the same in [MDX](mdx.mdx).

## Code blocks

Fenced code blocks are highlighted by [Shiki](https://shiki.style/), in both
light and dark modes. Name the language after the opening fence. A block with
an unknown language, or none, is shown as plain text.

````markdown
```ts
const answer: number = 42
```
````

## Tables and HTML

Tables use the usual pipe syntax. HTML in a markdown file is kept as written,
so build only files you trust.

```markdown
| Option | Default |
|--------|---------|
| port   | 4321    |
```
