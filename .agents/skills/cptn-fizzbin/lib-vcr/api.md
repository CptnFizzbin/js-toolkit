# VCR API

| Export                 | Kind       | Purpose                                                                                                                                             |
|------------------------|------------|-----------------------------------------------------------------------------------------------------------------------------------------------------|
| `VCR`                  | class      | Owns a cassettes directory and a mode; wraps calls.                                                                                                 |
| `VcrOptions`           | interface  | `{ cassettesDir: string; mode?: VcrMode; sanitizers?: Sanitizer[]; passthroughDuringUpdate?: boolean }`                                                 |
| `VcrWrapperOptions<T>` | interface  | `{ sanitizer?: (value: T) => T; sanitizers?: Sanitizer[]; passthroughDuringUpdate?: boolean }`                                                          |
| `Sanitizer`            | interface  | `{ sanitize(value: JsonValue, { path: string[], subValue(value, { path? }) }): JsonValue }` — called per node; returned arrays/objects are walked.  |
| `SanitizerFactory<O>`  | interface  | `{ create(options?: O): Sanitizer }` — standard shape for configurable sanitizers.                                                                  |
| `sanitizeValue(v, s)`  | function   | Applies sanitizers `s` deeply to `v`.                                                                                                               |
| `defaultSanitizers`    | const      | Pre-created `embeddedJsonSanitizer`, `sensitiveKeySanitizer`, `authSchemeSanitizer` (redact password/token/apiKey/... keys, Bearer/Basic strings). |
| `sensitiveKeySanitizer`| factory    | Options `{ patterns?: (string \| RegExp)[]; redact?: (value: string) => string }`. Also `authSchemeSanitizer`, `embeddedJsonSanitizer`, `REDACTED`, `defaultSensitiveKeyPatterns`. |
| `VcrModes`             | const      | `{ DryRun: "dry-run", Playback: "playback", Record: "record", Update: "update" }`                                                                   |
| `VcrMode`              | type       | Union of the `VcrModes` values.                                                                                                                     |
| `isVcrMode(value)`     | type guard | Checks a string (env/config) is a valid `VcrMode`.                                                                                                  |
| `Cassette`             | class      | Low-level JSON cassette file: `Cassette.load(file)`, `getNext`, `setNext`, `hasKey`, `hasNext`, `rewind`, `save`, `exists`. Rarely needed directly. |

Note: sanitizers (`sanitizer`, `sanitizers`) apply only when recording (see
[gotchas.md](gotchas.md)). `defaultSanitizers` apply by default to redact common
secrets (pass `sanitizers: []` to disable). In `update` mode,
`passthroughDuringUpdate: true` returns the live unsanitized value to the caller while
recording the sanitized one.

`VCR` members:

- `readonly mode: VcrMode`
- `use(cassetteName): Promise<{ done(): Promise<void> }>` — loads
  `cassettesDir/cassetteName`. Include the `.json` extension; a missing file
  starts an empty cassette.
- `done(): Promise<void>` — saves (skipped in `playback`) and unloads. Safe to
  call when nothing is loaded.
- `wrap(key, fn, opts?)` — sync `() => T`.
- `wrapAsync(key, fn, opts?)` — `() => Promise<T>`.
- `wrapGenerator(key, fn, opts?)` — `() => Generator<T, void, unknown>`; records
  each yielded item.
- `wrapAsyncGenerator(key, fn, opts?)` —
  `() => AsyncGenerator<T, void, unknown>`.
