---
order: 6
---

# Navigation

The sidebar, the URLs and the previous and next links all come from one tree.

## From folders

Without a `nav` setting, the whole content directory is used:

| File                  | URL              |
|-----------------------|------------------|
| `index.md`            | `/`              |
| `guides/index.md`     | `/guides/`       |
| `guides/setup.md`     | `/guides/setup/` |
| `guides/deep/more.md` | `/guides/deep/more/` |

Pages in a folder are sorted by `order`, then `index.md`, then file name.

## From the config file

`nav` chooses what is listed and in which order.

```yaml
nav:
  - page: index.md            # one page
    label: Home
  - directory: guides         # every page in a folder
    label: Guides
  - label: Reference          # a group, published under /reference
    items:
      - page: faq.md
        path: /help           # published at /help instead
      - options.md            # a plain string is shorthand
  - label: Blog               # a link elsewhere
    href: https://example.com
  - api: true                 # where the API reference goes
```

| Entry       | Keys                                        |
|-------------|---------------------------------------------|
| `page`      | `label`, `title`, `path`, `name`            |
| `directory` | `label`, `path`                             |
| `items`     | `label` (required), `path`                  |
| `href`      | `label` (required)                          |
| `api`       | `label`, `path`                             |

A plain string ending in `.md`, `.mdx`, `.tsx` or `.jsx` is a `page`; any other
string is a `directory`. A page listed by itself is left out of any `directory`
that would also include it.

With `nav` set, a markdown page it does not reach is not built, and the build
warns about it.

## Which setting wins

Front matter wins over `docs.config.yaml`, which wins over the folder structure.

| Value | Fallback when neither sets it           |
|-------|-----------------------------------------|
| Route | The file's path                         |
| Title | First `#` heading, then the file name   |
| Label | The title                               |

Two pages that resolve to the same route stop the build.

## Path prefixes

Each key of `paths` is a prefix for a directory. It must end in `/`. `/` is the
content directory, and the others are shortcuts for use in `nav` and
`api.models`. The longest matching prefix wins.

```yaml
paths:
  "/": ./docs/
  "~package/": ./packages/
```

Prefixes do not apply to links inside pages.

## Markdown outside the content directory

A `page` or `directory` can point outside the content directory, so a package's
README can be published where it is:

```yaml
nav:
  - page: ~package/json/README.md   # published at /json
    label: JSON
```

A `README.md` or `index.md` listed this way takes its folder's name as its URL.
Images it refers to are copied, if they are inside the project. Only `.md` files
can come from outside: MDX and React pages must be in the content directory.
