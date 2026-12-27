---
order: 1
---

# Getting started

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
