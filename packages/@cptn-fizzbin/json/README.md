# @cptn-fizzbin/json

Minimal TypeScript package providing recursive JSON types, type guards, and
deep-traversal utilities.

---

## Installation

```bash
yarn add @cptn-fizzbin/json
```

---

## Types

### `JsonValue`

A union type representing any value that can appear in a JSON structure,
including `undefined` for optional object fields:

```ts
type JsonValue =
  string
  | number
  | boolean
  | null
  | undefined
  | JsonArray
  | JsonObject;
```

### `JsonObject`

A string-keyed record of `JsonValue`:

```ts
type JsonObject = { [key: string]: JsonValue };
```

### `JsonArray`

An array of `JsonValue`:

```ts
type JsonArray = JsonValue[];
```

---

## Type guards

### `isJsonObject(value)`

Returns `true` and narrows to `JsonObject` when `value` is a non-null,
non-array object.

```ts
if (isJsonObject(value)) {
  console.log(value['key']);
}
```

### `isJsonArray(value)`

Returns `true` and narrows to `JsonArray` when `value` is an array.

```ts
if (isJsonArray(value)) {
  value.forEach(item => console.log(item));
}
```

---

## Utilities

### `deepMap(obj, mapper)`

Recursively walks a `JsonValue` tree and returns a new tree where every node
has been passed through `mapper`. The original value is never mutated.

The `mapper` receives the current value and a `DeepMapData` context object:

| Field     | Type                                   | Description                                           |
|-----------|----------------------------------------|-------------------------------------------------------|
| `key`     | `string`                               | The key of the current node within its parent.        |
| `fullKey` | `string`                               | Dot-separated path from the root to the current node. |
| `parent`  | `JsonObject \| JsonArray \| undefined` | The parent container of the current node.             |

```ts
import { deepMap } from '@cptn-fizzbin/json';

const result = deepMap(config, (value) => {
  if (typeof value === 'string') return value.trim();
  return value;
});
```

---

### `deepForEach(obj, callback)`

Recursively walks a `JsonValue` tree and calls `callback` for every node.
Receives the same `DeepForEachData` context as `deepMap`.

```ts
import { deepForEach } from '@cptn-fizzbin/json';

deepForEach(config, (value, { fullKey }) => {
  if (value === null) console.warn(`Null value at ${fullKey}`);
});
```

---

### `JsonUtils`

A namespace object bundling `deepForEach` and `deepMap` for consumers who
prefer a single import:

```ts
import { JsonUtils } from '@cptn-fizzbin/json';

JsonUtils.deepMap(config, mapper);
JsonUtils.deepForEach(config, callback);
```

### `JsonObjectUtils.dotNotation(data, path)`

Reads a nested value by dot-separated path, returning `undefined` if any
segment is missing:

```ts
import { JsonObjectUtils } from '@cptn-fizzbin/json';

JsonObjectUtils.dotNotation({ a: { b: 1 } }, 'a.b'); // 1
```

## License

Licensed under the [MIT License](LICENSE).
