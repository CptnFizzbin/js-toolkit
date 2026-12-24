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

## Concepts

- **VCR** — entry point. Owns a cassettes directory and a mode. Only one
  cassette can be loaded at a time (`use()` … `done()`).
- **Cassette** — a JSON file mapping each key to an ordered list of recorded
  values.
- **Key** — the string passed to `wrap*`. Keys identify *sequences*, not
  requests: the Nth call with a key reads or writes the Nth value. Call
  arguments are not part of the key, so include an identifier in the key if
  call order may vary.
- **Sanitizer** — optional `(value) => value` function (per call) and/or
  `Sanitizer` objects (`sanitizers`, per VCR or per call) applied before a
  value is recorded. They only run while recording; playback returns the
  stored (already sanitized) value. In `update` mode with `passthroughDuringUpdate`,
  the caller receives the live, unsanitized value instead.
- **Mode** — controls whether calls are replayed, recorded or passed through:

| Mode | Key already recorded | Key not recorded | Saves on `done()` |
|---|---|---|---|
| `playback` (default) | replay, function not called | throws | no |
| `record` | replay, function not called | call and record | yes |
| `update` | call and overwrite | call and record | yes |
| `dry-run` | call; cassette ignored | call | no |

## API overview

| Export | Kind | Purpose |
|---|---|---|
| `VCR` | class | `new VCR({ cassettesDir, mode? })`; `use(name)`, `done()`, `wrap`, `wrapAsync`, `wrapGenerator`, `wrapAsyncGenerator`, readonly `mode`. |
| `VcrOptions` | interface | Constructor options: `cassettesDir: string`, `mode?: VcrMode`, `sanitizers?: Sanitizer[]`, `passthroughDuringUpdate?: boolean`. |
| `VcrWrapperOptions<T>` | interface | `sanitizer?: (value: T) => T`, `sanitizers?: Sanitizer[]`, `passthroughDuringUpdate?: boolean`. |
| `Sanitizer` | interface | `{ sanitize(value: JsonValue, { path, subValue }): JsonValue }`. |
| `SanitizerFactory<TOptions>` | interface | `{ create(options?: TOptions): Sanitizer }` — standard shape for configurable sanitizers. |
| `sanitizeValue` | function | `sanitizeValue(value, sanitizers)` — applies sanitizers deeply. |
| `defaultSanitizers` | const | `embeddedJsonSanitizer`, `sensitiveKeySanitizer` and `authSchemeSanitizer`, pre-created. |
| `sensitiveKeySanitizer` | factory | Redacts properties by key; options `patterns?: (string \| RegExp)[]` (default `defaultSensitiveKeyPatterns`) and `redact?: (key: string, value: string) => string`. |
| `authSchemeSanitizer`, `embeddedJsonSanitizer` | factory | Redact `Bearer`/`Basic` credentials; sanitize JSON embedded in strings. |
| `REDACTED`, `defaultSensitiveKeyPatterns` | const | Replacement marker and default key patterns. |
| `VcrModes` | const | `DryRun`, `Playback`, `Record`, `Update`. |
| `VcrMode` | type | `"dry-run" \| "playback" \| "record" \| "update"`. |
| `isVcrMode` | function | Type guard for validating mode strings from env/config. |
| `Cassette` | class | Low-level cassette file access (`load`, `save`, `getNext`, `setNext`, `hasKey`, `hasNext`, `rewind`, `exists`). |

### Wrapper methods

| Method | Wraps | Records |
|---|---|---|
| `wrap(key, fn, opts?)` | `() => T` | return value |
| `wrapAsync(key, fn, opts?)` | `() => Promise<T>` | resolved value |
| `wrapGenerator(key, fn, opts?)` | `() => Generator<T>` | array of yielded values |
| `wrapAsyncGenerator(key, fn, opts?)` | `() => AsyncGenerator<T>` | array of yielded values |

Generators record only the items actually consumed, so a consumer that
`break`s early produces a shorter recording.

### Sanitizers

A `Sanitizer` is called for every node of a value, starting at the root, with
the node's `path` (keys/indexes). If it returns an array or object, its
children are sanitized in turn. `subValue(value, { path? })` re-runs all
sanitizers on a value, e.g. for JSON embedded in a string:

```ts
import { defaultSanitizers, sensitiveKeySanitizer, type Sanitizer } from '@cptn-fizzbin/vcr';

const bodySanitizer: Sanitizer = {
  sanitize: (value, { path, subValue }) =>
    path.at(-1) === 'body' && typeof value === 'string'
      ? JSON.stringify(subValue(JSON.parse(value)))
      : value,
};

const vcr = new VCR({
  cassettesDir,
  sanitizers: [...defaultSanitizers, bodySanitizer,
    sensitiveKeySanitizer.create({ patterns: ['pin'], redact: (_key, v) => `len:${v.length}` })],
});
```

Passing `sanitizers` replaces `defaultSanitizers` (spread them to keep them; `[]` disables). Global (`VcrOptions.sanitizers`) run before per-call
ones, after the per-call `sanitizer` function.

### Returning live data in `update` mode

By default the sanitized value is also what `wrap*` returns while recording.
Set `passthroughDuringUpdate: true` (on `VcrOptions` or per call) to have `update` mode
return the live, unsanitized value to the caller while still writing the
sanitized value to the cassette — useful when the code under test needs the
real token/ID it just received. It has no effect in other modes.

### Errors

The following are thrown but **not exported** from the package entry; match
on `error.name` if needed.

| `name` | When |
|---|---|
| `CassetteInUseError` | `use()` called while another cassette is loaded |
| `NoCassetteLoadedError` | `wrap*` called before `use()` (not in `dry-run`) |
| `NoTrackError` | playback of a key with no recordings |
| `EndOfTapeError` | more calls for a key than were recorded |

## Configuration

| Setting | Default | Notes |
|---|---|---|
| `cassettesDir` | — (required) | Resolved to an absolute path. Cassette names passed to `use()` are relative to it; include `.json`. |
| `mode` | `VCR_MODE` env var, else `playback` | Invalid `VCR_MODE` values are ignored. The env var is read once at module import. |

In this monorepo, test configuration (`config.yaml` at the repo root) exposes
`vcr.mode: ${VCR_MODE:-playback}` and is loaded with [`@cptn-fizzbin/configly`](configly.md);
use `config.local.yaml` (git-ignored) to default to `update` locally.

## Example: recording a client behind an interface

Wrap a real client in a VCR-backed double that implements the same interface:

```ts
interface UserDirectory {
  getUser(id: string): Promise<User>;
  listUsers(): AsyncGenerator<User>;
}

export class VcrUserDirectory implements UserDirectory {
  private readonly vcr: VCR;

  constructor(private readonly client: UserDirectory, mode: VcrMode) {
    this.vcr = new VCR({ cassettesDir: path.resolve(import.meta.dirname, '__cassettes__'), mode });
  }

  use(name: string) { return this.vcr.use(name); }
  done() { return this.vcr.done(); }

  getUser(id: string) {
    return this.vcr.wrapAsync('getUser', () => this.client.getUser(id), {
      sanitizer: (user) => this.sanitizeUser(user),
    });
  }

  listUsers() {
    return this.vcr.wrapAsyncGenerator('listUsers', () => this.client.listUsers(), {
      sanitizer: (user) => this.sanitizeUser(user),
    });
  }
}
```

A sanitizer can replace names, emails and locations with seeded
`@faker-js/faker` values so cassettes contain no personal data and re-records
are stable. The test then runs each case inside `use('<case>.json')` / `done()`.
Generic secrets (passwords, tokens) can instead use `sanitizers: defaultSanitizers`.

## Testing

- Run `yarn test` in `packages/@cptn-fizzbin/vcr` for the package's own unit tests.
- Re-record fixtures with `VCR_MODE=update yarn test`; review the cassette diff
  for leaked secrets before committing.
- `update` never removes keys that are no longer used; delete a cassette file
  for a clean re-record.

## Source

`packages/@cptn-fizzbin/vcr`
