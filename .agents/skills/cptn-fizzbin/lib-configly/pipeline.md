# Pipeline, hooks and merge rules

`loadConfig` runs these steps; `parseData` starts at step 3 with `options.data`.

```
read each file → onFileLoaded → deep-merge → afterMerged → parseValue (every node) → resolve $!provider{} tokens → schema
```

1. For each `configFiles` entry, in order: read the file (UTF-8), `YAML.parse`
   it, and require the root to be a mapping (object).
2. Call every plugin's `onFileLoaded(config, { ...ctx, filePath })` in
   array order. The hook may **mutate** `config`; its return value is ignored.
3. Deep-merge all objects with `ts-deepmerge` (later wins).
4. Call every `afterMerged(merged, ctx)` in order. Mutate in place; the
   return value is ignored.
5. Walk the merged tree **pre-order**, starting with the root object. For each
   node, every `parseValue(value, ctx)` runs in order (`ctx.path` is the key
   path, e.g. `db.hosts[0]`), each receiving the previous one's result. Then,
   if the value is a string, `$!provider{…}` tokens are resolved (see
   [provider-tokens.md](provider-tokens.md)). If the result is an
   object/array, its children are then walked too, so a `parseValue` that
   returns an object gets that object traversed.

   Around the walk, every provider's `beforeResolve(ctx)` runs once before
   the first node and `afterResolve(ctx)` runs once in a `finally` block.
6. If `emptyStringAsUndefined` is true, any `''` produced by step 5 becomes
   `undefined`.
7. If `schema` is set, run `schema['~standard'].validate(parsed)` and return
   `result.value`; otherwise return the parsed object.

`ctx` is a `ConfiglyContext`:
`{ logger: ConfiglyLogger; emptyStringAsUndefined: boolean }`.

All hooks may return a `Promise`; each is awaited before the next runs.

## Merge rules (`ts-deepmerge` v8 defaults)

| Earlier  | Later       | Result                             |
|----------|-------------|------------------------------------|
| object   | object      | recursive merge                    |
| `[1, 2]` | `[2, 3]`    | `[1, 2, 3]` (concatenated, unique) |
| any      | `null`      | `null`                             |
| any      | `undefined` | `undefined`                        |
| scalar   | scalar      | later                              |

## Custom plugins

Implement any hook (all may be async); `parseValue` also receives
`ctx.path`, and `providers` registers token providers:

```ts
import type { ConfiglyPluginObject } from '@cptn-fizzbin/configly';

const trimStrings: ConfiglyPluginObject = {
  parseValue: (value) => (typeof value === 'string' ? value.trim() : value),
};
```

`plugins` entries can also be factories (`ConfiglyPluginFactory`) receiving a
`PluginContext` (`{ configly, logger }`), each called once; use one to pass the
logger down:

```ts
loadConfig({ configFiles, plugins: [({ logger }) => myPlugin({ logger })] });
```
