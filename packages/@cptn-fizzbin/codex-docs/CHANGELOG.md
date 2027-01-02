# @cptn-fizzbin/codex-docs

## 0.3.1

### Patch Changes

- aad442e: chore(deps-dev): Bump the dev-dependencies group across 1 directory with 6 updates
- aad442e: chore(deps): Bump the production-dependencies group across 1 directory with 12 updates
- aad442e: chore(deps): Bump @fontsource/josefin-sans from 5.3.1 to 6.0.1
- aad442e: chore(deps): Bump @fontsource/poiret-one from 5.3.1 to 6.0.1
- aad442e: chore(deps): Bump @fontsource/limelight from 5.3.1 to 6.0.0
- Updated dependencies [aad442e]
  - @cptn-fizzbin/configly@0.1.3

## 0.3.0

### Minor Changes

- a08bacc: Fenced `mermaid` blocks in markdown pages are drawn as diagrams.
- a08bacc: Pages can show breadcrumbs: set `breadcrumbs: true` in a page's front matter, or in the `config` of a React page.

### Patch Changes

- 604e87f: Pages with `sidebar: false`, such as a home page, now open the full navigation in a drawer at every screen size. Before, their drawer held only the header links.

## 0.2.0

### Minor Changes

- a91b32d: Add features a site moving from Docusaurus needs. Existing configs keep working.
  
  - Admonitions (`:::note`, `:::tip`, `:::info`, `:::warning`, `:::danger`) in markdown and MDX.
  - Dropdown groups in `header.links`, also reachable from the menu on narrow screens.
  - A dismissible announcement `banner`.
  - "Edit this page" links with `editUrl`.
  - A `favicon` setting and a `staticDir` copied to the site's root.
  - Separate `theme.light` and `theme.dark` colours.
  - Warnings for broken `#anchors`, links that start with `/`, and header and hero links.
    A build that was quiet before may now report some.
  
  `DocsConfig["header"]["links"]` can now hold groups, so code that reads it has to tell them apart.

## 0.1.0

### Minor Changes

- 54ce0c8: First release of Codex Docs: the `codex build` and `codex serve` commands, markdown and MDX pages, React pages made with `createPage`, and UI components from `@cptn-fizzbin/codex-docs/ui`. React and MUI are peer dependencies.

### Patch Changes

- 54ce0c8: Support Node 22 (`^22.24.0`) again alongside Node 24 and 26.
- Updated dependencies [86c0000]
- Updated dependencies [9613e9b]
- Updated dependencies [3c86366]
- Updated dependencies [86c0000]
- Updated dependencies [54ce0c8]
  - @cptn-fizzbin/configly@0.1.2
