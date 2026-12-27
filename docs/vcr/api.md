---
order: 6
---

# API overview

Part of [`@cptn-fizzbin/vcr`](index.md).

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

## Wrapper methods

| Method | Wraps | Records |
|---|---|---|
| `wrap(key, fn, opts?)` | `() => T` | return value |
| `wrapAsync(key, fn, opts?)` | `() => Promise<T>` | resolved value |
| `wrapGenerator(key, fn, opts?)` | `() => Generator<T>` | array of yielded values |
| `wrapAsyncGenerator(key, fn, opts?)` | `() => AsyncGenerator<T>` | array of yielded values |

Generators record only the items actually consumed, so a consumer that
`break`s early produces a shorter recording.
