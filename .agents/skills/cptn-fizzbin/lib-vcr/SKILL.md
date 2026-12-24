---
name: lib-vcr
description: Record and replay the results of arbitrary function calls (HTTP clients, generators, random values) to JSON cassette files using @cptn-fizzbin/vcr so integration tests run deterministically offline. Use when writing record/replay integration tests, wrapping a client in a test double, choosing a VCR_MODE (playback/record/update/dry-run), sanitizing recorded fixtures, or working with VCR, VcrModes, VcrMode, isVcrMode, Cassette, wrap, wrapAsync, wrapGenerator, or wrapAsyncGenerator.
---

# VCR

`@cptn-fizzbin/vcr` is transport-agnostic: instead of intercepting the network,
you wrap *function calls* and VCR stores each call's return value in a JSON
"cassette" under a string key you choose.

```
new VCR({ cassettesDir, mode }) → vcr.use("name.json") → vcr.wrap*(key, fn) → done()
```

## Installation

```bash
yarn add -D @cptn-fizzbin/vcr
```

ESM only, Node `^22.24.0 || ^24.22.1 || >=26.12.1`. Values are typed as `JsonValue`
(from `@cptn-fizzbin/json`) by default.

## Quick start

```ts
import path from 'node:path';
import { VCR } from '@cptn-fizzbin/vcr';
import { afterEach, expect, it } from 'vitest';

// No `mode`: falls back to process.env.VCR_MODE, then "playback".
const vcr = new VCR({
  cassettesDir: path.resolve(import.meta.dirname, '__cassettes__'),
});

// Lets the next test call use() even if this one threw before done().
afterEach(() => vcr.done());

it('fetches a user', async() => {
  const { done } = await vcr.use('fetches-a-user.json');

  const user = await vcr.wrapAsync('getUser', () => api.getUser(1), {
    sanitizer: (u) => ({ ...u, apiKey: 'REDACTED' }),
  });
  await done();

  expect(user.name).toBe('Ada Lovelace');
});
```

Record locally with `VCR_MODE=update yarn test`, commit the cassette files, and
run CI without `VCR_MODE` (playback).

`defaultSanitizers` (redacting common secrets) apply by default; pass
`sanitizers: []` to disable or `[...defaultSanitizers, mine]` to extend
(custom ones implement `Sanitizer`, configurable ones `SanitizerFactory`),
and use `passthroughDuringUpdate: true` when `update`-mode callers need the unsanitized
live value.

## When to read what

- [api.md](api.md) — load for the export table and `VCR` members (`use`,
  `done`, `wrap*`).
- [modes.md](modes.md) — load when choosing a `VCR_MODE`/`mode` or resolving
  how the mode is picked.
- [pattern-test-double.md](pattern-test-double.md) — load when wrapping a
  client behind its interface with sanitizers.
- [gotchas.md](gotchas.md) — load when debugging cassette errors, key
  sequencing, generators, JSON round-tripping or sanitizers.
