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

## Getting started

```ts
import { deepForEach, deepMap, isJsonObject, type JsonObject, type JsonValue } from '@cptn-fizzbin/json';

const raw: JsonValue = JSON.parse(text);
if (!isJsonObject(raw)) throw new Error('Expected a JSON object');

const redacted = deepMap(raw, (value, { key }) => {
  return key === 'password' ? '[REDACTED]' : value;
}) as JsonObject;

deepForEach(raw, (value, { fullKey }) => {
  if (value === null) console.warn(`Null value at ${fullKey}`);
});
```

## Guides

- [Types and traversal](traversal.md)
- [API overview](api.md)
