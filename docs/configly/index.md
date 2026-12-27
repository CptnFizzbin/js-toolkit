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

## Getting started

A typical layout is a committed `config.yaml` plus an optional, git-ignored
`config.local.yaml` for developer overrides:

```yaml
# config.yaml
db:
  url: postgres://db.example.com
  port: 5432
  username: $!?env{DB_USERNAME}
  password: $!?env{DB_PASSWORD}

vcr:
  mode: ${VCR_MODE:-playback}
```

```yaml
# config.local.yaml
vcr:
  mode: ${VCR_MODE:-update}
```

```ts
import * as path from 'node:path';
import { loadConfig, plugins } from '@cptn-fizzbin/configly';
import { z } from 'zod';

const rootDir = path.resolve(import.meta.dirname, '..');

export const loadAppConfig = () => {
  return loadConfig({
    configFiles: [
      path.resolve(rootDir, 'config.yaml'),
      { optional: path.resolve(rootDir, 'config.local.yaml') },
    ],
    plugins: [plugins.envVariables()],
    schema: z.object({
      db: z.object({
        url: z.string(),
        port: z.number().optional(),
        username: z.string().optional(),
        password: z.string().optional(),
      }),
      vcr: z.object({ mode: z.enum(['playback', 'record', 'update']) }),
    }),
  });
};
```

`loadAppConfig()` resolves to an object typed from the schema.

## Guides

- [Loading configuration](loading.md)
- [Plugins](plugins.md)
- [Provider tokens](provider-tokens.md)
- [Loader options](options.md)
- [Testing](testing.md)
- [API overview](api.md)
