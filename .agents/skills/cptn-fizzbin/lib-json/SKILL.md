---
name: lib-json
description: Type and traverse JSON-shaped data with @cptn-fizzbin/json. Use when typing parsed JSON/YAML/config objects, narrowing unknown JSON values, or recursively transforming or visiting every node of a JSON tree, or when working with JsonValue, JsonObject, JsonArray, isJsonObject, isJsonArray, deepMap, deepForEach, DeepMapData, DeepForEachData or JsonUtils.
---

# JSON

Recursive JSON types, type guards, and pre-order deep traversal helpers.

## Installation

```bash
yarn add @cptn-fizzbin/json
```

## Quick start

```ts
import {
  deepForEach,
  deepMap,
  isJsonObject,
  type JsonObject,
  type JsonValue
} from '@cptn-fizzbin/json';

const raw: JsonValue = JSON.parse(text);
if (!isJsonObject(raw)) throw new Error('Expected an object');

const redacted = deepMap(raw, (value, { key }) => {
  return key === 'password' ? '[REDACTED]' : value;
}) as JsonObject;

deepForEach(raw, (value, { fullKey }) => {
  if (value === null) console.warn(`null at ${fullKey}`);
});
```

## When to read what

- [api.md](api.md) — load to look up exports, types and signatures.
- [traversal-and-gotchas.md](traversal-and-gotchas.md) — load before using
  `deepMap` / `deepForEach` (visit order, `fullKey`, subtree replacement) or when
  debugging typing/mutation surprises.
