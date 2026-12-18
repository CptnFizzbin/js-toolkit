# VCR gotchas

- **One cassette at a time.** `use()` while another is loaded throws
  `CassetteInUseError`. Always `done()`, and also in `afterEach`.
- **`wrap*` before `use()`** throws `NoCassetteLoadedError` (except `dry-run`; see [modes.md](modes.md)).
- **Keys are sequences, not request matchers.** Arguments are not part of the
  key; the Nth call with key `"search"` replays the Nth recording. If call
  order/count changes, re-record. Put IDs in the key (`` `getUser:${id}` ``)
  when order is not deterministic.
- **Past the end of a key** throws `EndOfTapeError`; a missing key in playback
  throws `NoTrackError`. These error classes are **not exported** — match on
  `error.name` if you must.
- **Generators record what was consumed.** If the consumer `break`s early only
  the yielded items are saved; playback must not consume more. Playback lookup
  happens eagerly when `wrapGenerator`/`wrapAsyncGenerator` is called.
- **Values round-trip through JSON.** Class instances lose prototypes, `Date`
  becomes a string, `undefined` array items become `null`.
- **Sanitizers run only while recording**, and by default the sanitized value is
  also what `wrap*` returns then — so tests see sanitized data. In `update`
  mode set `passthroughDuringUpdate: true` (VCR or per call) to return the live value
  while only the cassette gets the sanitized copy (e.g. real tokens the client
  must reuse). Seed any faker used in a sanitizer so re-records are stable.
- **`Sanitizer`s are walked per node.** `sanitize` sees the root first, then
  each child of any returned array/object; use `subValue` for embedded JSON.
  Order: per-call `sanitizer` fn, then VCR `sanitizers`, then per-call
  `sanitizers`. `defaultSanitizers` applies by default and is key-name based — still review
  cassettes for leaked secrets.
- **`update` never deletes** (see [modes.md](modes.md)) keys that are no longer exercised, nor trailing
  entries when a key is called fewer times. Delete the cassette for a clean
  re-record.
- Sanitize tokens, emails and hostnames before they reach disk.
