---
order: 2
---

# Concepts and modes

Part of [`@cptn-fizzbin/vcr`](index.md).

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

## Errors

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
`vcr.mode: ${VCR_MODE:-playback}` and is loaded with [`@cptn-fizzbin/configly`](../configly/index.md);
use `config.local.yaml` (git-ignored) to default to `update` locally.
