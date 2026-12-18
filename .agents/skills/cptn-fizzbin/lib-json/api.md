# @cptn-fizzbin/json API

| Export                            | Purpose                                                                       |
|-----------------------------------|-------------------------------------------------------------------------------|
| `JsonValue`                       | `string \| number \| boolean \| null \| undefined \| JsonArray \| JsonObject` |
| `JsonObject`                      | `{ [key: string]: JsonValue }`                                                |
| `JsonArray`                       | `JsonValue[]`                                                                 |
| `isJsonObject(v: JsonValue)`      | Narrows to `JsonObject` (non-null, non-array object).                         |
| `isJsonArray(v: JsonValue)`       | Narrows to `JsonArray`.                                                       |
| `deepMap(obj, mapper)`            | Returns a new tree (typed `JsonValue`) with every node passed through `mapper(value, data)`. |
| `deepForEach(obj, callback)`      | Calls `callback(value, data)` for every node.                                 |
| `DeepMapData` / `DeepForEachData` | `{ key: string; fullKey: string; parent?: JsonObject \| JsonArray }`          |
| `JsonUtils`                       | `{ deepMap, deepForEach }` namespace.                                         |
| `JsonObjectUtils.dotNotation(obj, path)` | Reads a nested value by dot-separated path; `undefined` if any segment is missing. |

`DeepMapData` fields: `key` is the current property name or array index (as a string), `fullKey` is the dot-joined path from the root, and `parent` is the original containing object/array (all empty/undefined for the root). See [traversal-and-gotchas.md](traversal-and-gotchas.md).
