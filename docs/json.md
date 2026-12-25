# @cptn-fizzbin/json

`@cptn-fizzbin/json` provides recursive TypeScript types for JSON-shaped data,
type guards to narrow them, and two deep-traversal helpers — `deepMap` and
`deepForEach` — that visit every node of a JSON tree with its key, dotted path
and parent. It has no runtime dependencies and underpins the plugins in
[@cptn-fizzbin/configly](configly.md).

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

const redacted = deepMap(raw, (value, { key }) =>
  key === 'password' ? '[REDACTED]' : value,
) as JsonObject;

deepForEach(raw, (value, { fullKey }) => {
  if (value === null) console.warn(`Null value at ${fullKey}`);
});
```

## Concepts

### Types

```ts
type JsonValue = string | number | boolean | null | undefined | JsonArray | JsonObject;
type JsonObject = { [key: string]: JsonValue };
type JsonArray = JsonValue[];
```

`undefined` is included so that optional object fields type-check naturally.

### Traversal

Both `deepMap` and `deepForEach` walk the tree **pre-order**: the callback is
invoked for the root first (with `key` and `fullKey` set to `''` and no
`parent`), then for each child, depth-first. Each call receives a context
object (`DeepMapData` / `DeepForEachData`):

| Field | Type | Description |
|---|---|---|
| `key` | `string` | Key within the parent; array indices as strings (`'0'`). |
| `fullKey` | `string` | Dot-separated path from the root, e.g. `'server.tls.certPath'` or `'items.0.name'`. |
| `parent` | `JsonObject \| JsonArray \| undefined` | The immediate container in the original tree. |

### `deepMap` replacement rule

`deepMap` never mutates its input; it returns a new tree. For each node:

- If the mapper returns the **same reference** it was given, `deepMap`
  descends into that node's children and builds a new container from the
  mapped results.
- If the mapper returns a **different value**, that value is used as-is and
  the node's original children are **not** visited.

This makes it easy to replace whole subtrees, e.g. turning
`{ $file: './logs' }` into a resolved path string.

## API overview

| Export | Kind | Purpose |
|---|---|---|
| `JsonValue` | type | Any JSON value (plus `undefined`). |
| `JsonObject` | type | String-keyed record of `JsonValue`. |
| `JsonArray` | type | Array of `JsonValue`. |
| `isJsonObject(value)` | function | Narrow a `JsonValue` to `JsonObject` (non-null, non-array object). |
| `isJsonArray(value)` | function | Narrow a `JsonValue` to `JsonArray`. |
| `deepMap(obj, mapper)` | function | Produce a transformed copy of a JSON tree. |
| `deepForEach(obj, callback)` | function | Visit every node of a JSON tree. |
| `DeepMapData` / `DeepForEachData` | types | Context passed to the mapper/callback. |
| `JsonUtils` | object | Namespace bundling `deepMap` and `deepForEach`. |
| `JsonObjectUtils.dotNotation(obj, path)` | function | Read a nested value by dot-separated path; `undefined` if any segment is missing. |

## Notes

- The type guards accept a `JsonValue`, not `unknown`.
- `deepMap` returns `JsonValue`; cast to `JsonObject` when the root is known
  to be an object.
- Keys that contain `.` make `fullKey` ambiguous; use `key` and `parent` when
  that matters.
