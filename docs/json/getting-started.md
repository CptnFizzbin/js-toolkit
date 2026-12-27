---
order: 1
---

# Getting started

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
