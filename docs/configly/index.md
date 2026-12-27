---
order: 1
---

# @cptn-fizzbin/configly

Configly is a YAML configuration loader for Node services. It reads one or
more YAML files, deep-merges them so later files override earlier ones, runs a
pipeline of plugins (environment-variable substitution, per-service
overrides, file-path resolution, or your own hooks), and optionally validates
and types the result with any [Standard Schema v1](https://github.com/standard-schema/standard-schema)
library such as Zod.

**Source:** `packages/@cptn-fizzbin/configly`

## Installation

```bash
yarn add @cptn-fizzbin/configly
```

- **Peer dependencies:** none.
- **Runtime dependencies:** `@cptn-fizzbin/json`, `@standard-schema/spec`, `ts-deepmerge`, `yaml`.
- **Optional:** a Standard Schema library for validation, e.g. `yarn add zod`.
- **Node:** `^22.24.0 || ^24.22.1 || >=26.12.1`.

## Guides

- [Getting started](getting-started.md)
- [Loading configuration](loading.md)
- [Plugins](plugins.md)
- [Provider tokens](provider-tokens.md)
- [Loader options](options.md)
- [Testing](testing.md)
- [API overview](api.md)
