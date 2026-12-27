---
order: 1
---

# @cptn-fizzbin/vcr

`@cptn-fizzbin/vcr` ("Verify, Cache, Replay") records the return values of
arbitrary function calls — HTTP client calls, generators, random IDs,
timestamps — into JSON *cassette* files and replays them on later runs. Tests
that depend on external services can then run deterministically, offline and
without credentials in CI. Unlike network-level tools such as Nock, it is
transport-agnostic: you choose which calls to wrap and under which key.

## Installation

```bash
yarn add -D @cptn-fizzbin/vcr
```

| Requirement | Value |
|---|---|
| Module format | ESM only |
| Node.js | `^22.24.0 \|\| ^24.22.1 \|\| >=26.12.1` |
| Dependencies | `@cptn-fizzbin/json` (installed automatically) |
| Peer dependencies | none |

## Getting started

```ts
import path from 'node:path';
import { VCR } from '@cptn-fizzbin/vcr';
import { afterEach, expect, it } from 'vitest';

const vcr = new VCR({
  cassettesDir: path.resolve(import.meta.dirname, '__cassettes__'),
});

// Unloads the cassette even when a test fails, so the next use() succeeds.
afterEach(() => vcr.done());

it('fetches a user', async () => {
  const { done } = await vcr.use('fetches-a-user.json');

  const user = await vcr.wrapAsync('getUser', () => api.getUser(1), {
    sanitizer: (u) => ({ ...u, apiKey: 'REDACTED' }),
  });
  await done();

  expect(user.name).toBe('Ada Lovelace');
});
```

1. Run once with `VCR_MODE=update` (or `record`) against the real service.
   `getUser` is called and its sanitized result is written to
   `__cassettes__/fetches-a-user.json`.
2. Commit the cassette.
3. Subsequent runs default to `playback`: the recorded value is returned and
   `getUser` is never called.

## Guides

- [Concepts and modes](concepts.md)
- [Sanitizers](sanitizers.md)
- [Recording a client](recording-a-client.md)
- [Testing](testing.md)
- [API overview](api.md)

## Source

`packages/@cptn-fizzbin/vcr`
