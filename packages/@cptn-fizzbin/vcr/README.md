# Verify, Cache, Replay (@cptn-fizzbin/vcr)

Testing tool for recording and replaying the results of arbitrary function
calls — HTTP requests, random values, timestamps, or anything else
non-deterministic or expensive — to and from JSON "cassette" files, so tests
can be re-run deterministically without making real calls to external services.

---

## Installation

```bash
yarn add -D @cptn-fizzbin/vcr
```

---

## Concepts

- **VCR** — the entry point. Owns a directory of cassettes and a `VcrMode`
  that controls whether calls are recorded, replayed, or updated.
- **Cassette** — a single JSON file holding the recorded values for one test,
  keyed by the string passed to `wrap*`. Each key stores an ordered list of
  values so repeated calls with the same key return successive recordings.
- **Mode** — one of `record`, `playback`, `update`, or `dry-run` (see below).
  Defaults to `playback`.

---

## Usage

```ts
import { VCR, VcrModes } from '@cptn-fizzbin/vcr';

const vcr = new VCR({
  cassettesDir: './__cassettes__',
  mode: process.env.CI ? VcrModes.Playback : VcrModes.Update,
});

test('fetches a user', async() => {
  const { done } = await vcr.use('fetches-a-user.json');

  const user = await vcr.wrapAsync('getUser', () => api.getUser(1));

  expect(user.name).toBe('Ada Lovelace');

  await done();
});
```

On the first run (in `record` or `update` mode), `getUser` is actually
invoked and its resolved value is written to
`__cassettes__/fetches-a-user.json`. On subsequent runs in `playback` mode,
the recorded value is returned directly and `getUser` is never called.

> [!NOTE]
> For mocking and recording HTTP traffic specifically, prefer a
> purpose-built library such as [Nock](https://github.com/nock/nock).
> `@cptn-fizzbin/vcr` is intentionally transport-agnostic and works best for
> wrapping whole function calls (API calls, random/time values, etc.)
> rather than intercepting requests at the network layer.

---

## Modes

### `VcrModes.Record`

Records new interactions to the cassette. If a recording already exists for
a key, it is replayed instead of calling the wrapped function again.

### `VcrModes.Playback`

Only replays recorded interactions. Throws if a key has no corresponding
recording — use this in CI to guarantee tests never make real calls.

### `VcrModes.Update`

Re-records interactions, overwriting any existing recordings for the keys
that are exercised while leaving unrelated keys untouched. Useful when
refreshing a cassette after a deliberate behavior change.

### `VcrModes.DryRun`

Bypasses the cassette entirely: every wrapped function is called for real and
nothing is read from or recorded to the cassette.

### Default mode and `VCR_MODE`

When `mode` is omitted, the VCR uses the value of the `VCR_MODE` environment
variable (`record`, `playback`, `update`, or `dry-run`) if it is set to a valid
mode, and falls back to `playback` otherwise. `VCR_MODE` is read once, when the
package is first imported.

```bash
VCR_MODE=update yarn test
```

---

## API

### `new VCR(options)`

| Option         | Type      | Description                                          |
|----------------|-----------|------------------------------------------------------|
| `cassettesDir` | `string`  | Directory containing cassette files.                 |
| `mode`         | `VcrMode` | Optional. One of `VcrModes.Record`, `.Playback`, `.Update`, or `.DryRun`. Defaults to `VCR_MODE` if valid, else `.Playback`. |
| `sanitizers`   | `Sanitizer[]` | Optional. Applied to every recorded value (see Sanitizers). Defaults to `defaultSanitizers`; pass `[]` to disable. |
| `passthroughDuringUpdate` | `boolean` | Optional. In `update` mode, return the live unsanitized value while recording the sanitized one. Defaults to `false`. |

### `vcr.use(cassetteName)`

Loads the named cassette and makes it active. Returns `{ done }`, where
`done()` saves the cassette (unless in playback mode) and clears the active
cassette so another one can be loaded.

### `vcr.wrap(key, fn, options?)`

Wraps a synchronous function. Records `fn()`'s return value under `key`, or
returns the recorded value in playback mode.

### `vcr.wrapAsync(key, fn, options?)`

Async counterpart to `wrap` for functions returning a `Promise`.

### `vcr.wrapGenerator(key, fn, options?)`

Wraps a synchronous generator function. Records every yielded value under
`key` as a sequence, or replays the recorded sequence in playback mode.

### `vcr.wrapAsyncGenerator(key, fn, options?)`

Async-generator counterpart to `wrapGenerator`.

#### Wrapper options

| Option      | Type                      | Description                                                                                                                                                                                                                                            |
|-------------|---------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `sanitizer` | `(value: TData) => TData` | Transforms a value before it is recorded and returned. Only applied in recording modes — playback returns the value exactly as it was recorded. Useful for stripping secrets, tokens, or other sensitive data before it is written to a cassette file. |
| `sanitizers` | `Sanitizer[]` | Additional deep sanitizers, applied after `sanitizer`. |
| `passthroughDuringUpdate` | `boolean` | Overrides the VCR-level `passthroughDuringUpdate` for this call. |

```ts
const user = await vcr.wrapAsync('getUser', () => api.getUser(1), {
  sanitizer: (user) => ({ ...user, apiKey: 'REDACTED' }),
});
```

### Sanitizers

A `Sanitizer` is `{ sanitize(value, { path, subValue }): JsonValue }`. It is
called for every node starting at the root; if it returns an array or object,
sanitization continues into the children. `subValue(value, { path? })` runs
all sanitizers over a value, e.g. `JSON.parse` → `subValue` → `JSON.stringify`
for JSON embedded in a string. Configurable sanitizers follow
`SanitizerFactory<TOptions>`: `{ create(options?): Sanitizer }`.

`defaultSanitizers` redacts common secrets and is applied by default (pass
`sanitizers: []` to disable, or spread it to extend):

- `sensitiveKeySanitizer` — properties whose key matches `patterns` (strings
  match exactly, case-insensitively; RegExps are tested; default
  `defaultSensitiveKeyPatterns`: password, secret, token, apiKey, auth,
  credential, privateKey, cookie, sessionId). `redact(key, value)` customizes
  the replacement for string values (default `"[REDACTED]"`).
- `authSchemeSanitizer` — `Bearer …` / `Basic …` credentials.
- `embeddedJsonSanitizer` — sanitizes JSON documents embedded in strings.

```ts
const vcr = new VCR({ cassettesDir, sanitizers: defaultSanitizers });
```

### Returning live data in `update` mode

Set `passthroughDuringUpdate: true` on `VcrOptions` or per call to make `update` mode
return the live, unsanitized value to the caller while recording only the
sanitized value. It has no effect in other modes.

---

## Cassette keys

Calling `wrap`/`wrapAsync`/`wrapGenerator`/`wrapAsyncGenerator` more than once
with the same `key` within a single cassette is supported: each call reads or
writes the next value in that key's recorded sequence, in call order.

## License

Licensed under [MPL 2.0](LICENSE). You can use this library in closed-source products, but if you distribute modified versions of its files, you must make the source of those files available under the MPL. Please consider sending improvements back as a pull request!
