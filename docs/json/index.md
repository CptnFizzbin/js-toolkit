---
order: 1
---

# @cptn-fizzbin/json

`@cptn-fizzbin/json` provides recursive TypeScript types for JSON-shaped data,
type guards to narrow them, and two deep-traversal helpers — `deepMap` and
`deepForEach` — that visit every node of a JSON tree with its key, dotted path
and parent. It has no runtime dependencies and underpins the plugins in
[@cptn-fizzbin/configly](../configly/index.md).

**Source:** `packages/@cptn-fizzbin/json`

## Installation

```bash
yarn add @cptn-fizzbin/json
```

- **Peer dependencies:** none.
- **Runtime dependencies:** none.
- **Node:** `^22.24.0 || ^24.22.1 || >=26.12.1`.

## Guides

- [Getting started](getting-started.md)
- [Types and traversal](traversal.md)
- [API overview](api.md)
