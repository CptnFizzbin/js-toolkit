---
order: 3
---

# API overview

Part of [`@cptn-fizzbin/json`](index.md).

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
