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
sidebar: false            # hide the navigation sidebar on this page
---
```

A `title` replaces the text of the first `#` heading. On a folder's `index.md`,
`name`, `path` and `navLabel` apply to the whole folder.

See [Navigation](navigation.md) for how these combine with the config file.

## Headings

The first `#` heading is the page's title. A page without one gets a heading
made from its title.

`##` and `###` headings are listed under "On this page". Each heading gets an
anchor from its text: `## Set it up` becomes `#set-it-up`, and a second heading
with the same text becomes `#set-it-up-1`.

## Links

Link to another page by the path of its file, relative to the current file.
Codex Docs turns it into the page's URL.

```markdown
[Setup](setup.md)
[A section of setup](../guides/setup.md#install)
```

- Links that start with `/` are taken from the site's `base`.
- Links with a scheme, such as `https:`, and `#anchors` are left as written.
- A link to a file that is not a published page is reported as a warning when
  the site is built. The build still succeeds.

## Images

Put images in the content directory and use relative paths. Only images that a
page refers to are copied to the site.

```markdown
![The architecture](images/architecture.svg)
```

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
