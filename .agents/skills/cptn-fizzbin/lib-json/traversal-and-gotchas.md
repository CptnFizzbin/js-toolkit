# Traversal semantics and gotchas

Types (`JsonValue`, `DeepMapData`, etc.) are listed in [api.md](api.md).

## Traversal semantics

- **Pre-order, root included.** The callback runs first for the root with
  `key: ''`, `fullKey: ''`, `parent: undefined`, then for each child.
- `fullKey` is dot-joined; array indices are stringified, so
  `key` and `fullKey` are always strings (e.g. `'0'`, `'a.b.0.c'`).
- `parent` is the immediate **original** container (not the mapped copy).
- `deepMap` recursion rule: if `mapper` returns the **same reference** it
  received, children are mapped into a fresh container; if it returns a
  **different** value, that value is used as-is and its subtree is **not**
  visited. Use this to replace whole subtrees:

```ts
const resolved = deepMap(config, (value) => {
  return isJsonObject(value) && typeof value.$ref === 'string'
    ? lookup(value.$ref)
    : value;
});
```

## Gotchas

- Guards take `JsonValue`, not `unknown`; cast `unknown` data to `JsonValue`
  first. `JSON.parse` returns `any`, so its result assigns directly.
- `deepMap` never mutates input; `deepForEach` does not either, but you can
  mutate via `parent[key]` — avoid adding/removing keys mid-iteration.
- `deepMap` returns `JsonValue`; cast back to `JsonObject` when you know the
  root is an object.
- `JsonValue` includes `undefined`, so `JSON.stringify` may drop keys.
- Keys containing `.` make `fullKey` ambiguous; match on `key` + `parent`
  instead.
