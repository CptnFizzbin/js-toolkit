---
order: 2
---

# Loading configuration

## Loading pipeline

```mermaid
flowchart TD
  read[Read each file] --> loaded[onFileLoaded] --> merge[Deep-merge] --> merged[afterMerged]
  merged --> parse[parseValue, every node] --> schema[Schema]
```

1. Each entry in `configFiles` is read and parsed as YAML. The document root
   must be a mapping.
2. Each plugin's `onFileLoaded` hook runs for every file (it may mutate
   the parsed object).
3. All file objects are deep-merged; later files win.
4. Each `afterMerged` hook runs once on the merged object.
5. The merged tree is walked from the root down; every `parseValue` hook runs
   on every node, in registration order, each receiving the previous result.
6. With `emptyStringAsUndefined: true`, empty strings become `undefined`.
7. If a `schema` is given, it validates the result and its output is returned.

`parseData` runs steps 3–7 on objects you already have in memory.

## Config file references

| Entry | Missing file |
|---|---|
| `'config.yaml'` | Throws `Required config file not found: <path>` |
| `{ required: 'config.yaml' }` | Same as a plain string |
| `{ optional: 'config.local.yaml' }` | Skipped |

Relative paths resolve against the process working directory, so prefer
absolute paths built from `import.meta.dirname`.

## Merging

Merging uses [`ts-deepmerge`](https://github.com/voodoocreation/ts-deepmerge)
defaults: objects merge recursively, scalars and `null` from later files
replace earlier values, and **arrays are concatenated with duplicates
removed** rather than replaced.
