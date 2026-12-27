---
order: 2
---

# Types and traversal

Part of [`@cptn-fizzbin/json`](index.md).

## Types

```ts
type JsonValue = string | number | boolean | null | undefined | JsonArray | JsonObject;
type JsonObject = { [key: string]: JsonValue };
type JsonArray = JsonValue[];
```

`undefined` is included so that optional object fields type-check naturally.

## Traversal

Both `deepMap` and `deepForEach` walk the tree **pre-order**: the callback is
invoked for the root first (with `key` and `fullKey` set to `''` and no
`parent`), then for each child, depth-first. Each call receives a context
object (`DeepMapData` / `DeepForEachData`):

| Field | Type | Description |
|---|---|---|
| `key` | `string` | Key within the parent; array indices as strings (`'0'`). |
| `fullKey` | `string` | Dot-separated path from the root, e.g. `'server.tls.certPath'` or `'items.0.name'`. |
| `parent` | `JsonObject \| JsonArray \| undefined` | The immediate container in the original tree. |

## `deepMap` replacement rule

`deepMap` never mutates its input; it returns a new tree. For each node:

- If the mapper returns the **same reference** it was given, `deepMap`
  descends into that node's children and builds a new container from the
  mapped results.
- If the mapper returns a **different value**, that value is used as-is and
  the node's original children are **not** visited.

This makes it easy to replace whole subtrees, e.g. turning
`{ $file: './logs' }` into a resolved path string.
