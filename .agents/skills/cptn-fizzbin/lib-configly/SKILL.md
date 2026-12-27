---
name: lib-configly
description: Load, deep-merge, transform and validate layered YAML configuration with @cptn-fizzbin/configly. Use when loading app/service config from YAML files, substituting environment variables (${VAR:-default}), resolving secrets with $!provider{ref} tokens (env), resolving per-service overrides or relative file paths, validating config with Zod/Standard Schema, writing configly plugins (`middleware` is a deprecated alias), or when working with loadConfig, parseData, Configly, plugins.envVariables, serviceOverrides, resolveFilepath, ConfiglyPlugin, ConfiglyPluginObject, ConfiglyPluginFactory, PluginContext, ConfiglyMiddleware (deprecated), ConfiglyProvider or ConfigFileRef.
---

# Configly

Configly reads one or more YAML files, deep-merges them (later files win), runs
plugins over the result, and optionally validates it with any
[Standard Schema v1](https://github.com/standard-schema/standard-schema)
schema (Zod, Valibot, …). The return type is inferred from the schema.

Pipeline: see [pipeline.md](pipeline.md) for the step-by-step order.

## Installation

```bash
yarn add @cptn-fizzbin/configly
yarn add zod   # optional — any Standard Schema v1 library works
```

## Quick start

```yaml
# config.yaml
server:
  port: ${PORT:-8080}
db:
  url: postgresql://${DB_USER}:${DB_PASS}@${DB_HOST:-localhost}/app
vcr:
  mode: ${VCR_MODE:-playback}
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
      // Developer overrides; absent in CI, so it must not be required.
      { optional: path.resolve(rootDir, 'config.local.yaml') },
    ],
    plugins: [plugins.envVariables()],
    schema: z.object({
      // Resolved values are strings unless cast (`|int`), so coerce numbers.
      server: z.object({ port: z.coerce.number() }),
      db: z.object({ url: z.string() }),
      vcr: z.object({ mode: z.enum(['playback', 'record', 'update']) }),
    }),
  });
};

const config = await loadAppConfig(); // typed from the schema
```

## When to read what

- [api.md](api.md) — exports, `LoaderOptions`, logger, and the list of thrown
  error messages. Load when calling `loadConfig`/`parseData` or diagnosing an
  error.
- [pipeline.md](pipeline.md) — hook order, merge rules (arrays concatenate),
  custom plugins. Load when writing plugins or debugging merge behaviour.
- [provider-tokens.md](provider-tokens.md) — `$!provider{ref}` grammar,
  defaults/casts/escapes, custom providers. Load when resolving
  secrets or env values.
- [plugins.md](plugins.md) — `envVariables`, `serviceOverrides`,
  `resolveFilepath` options and examples. Load when using per-service overrides
  or path resolution.
- [gotchas.md](gotchas.md) — pitfalls and common patterns (optional secrets,
  missing env vars). Load before finalising config code.
- [testing.md](testing.md) — injecting env, `parseData`, YAML fixtures, testing
  plugins. Load when writing tests.
