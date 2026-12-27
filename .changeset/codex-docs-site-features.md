---
"@cptn-fizzbin/codex-docs": minor
---

Add features a site moving from Docusaurus needs. Existing configs keep working.

- Admonitions (`:::note`, `:::tip`, `:::info`, `:::warning`, `:::danger`) in markdown and MDX.
- Dropdown groups in `header.links`, also reachable from the menu on narrow screens.
- A dismissible announcement `banner`.
- "Edit this page" links with `editUrl`.
- A `favicon` setting and a `staticDir` copied to the site's root.
- Separate `theme.light` and `theme.dark` colours.
- Warnings for broken `#anchors`, links that start with `/`, and header and hero links.
  A build that was quiet before may now report some.

`DocsConfig["header"]["links"]` can now hold groups, so code that reads it has to tell them apart.
