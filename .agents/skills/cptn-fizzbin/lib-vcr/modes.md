# VCR modes

| Mode                 | Key already recorded        | Key not recorded  | Saves on `done()` |
|----------------------|-----------------------------|-------------------|-------------------|
| `playback` (default) | replay; `fn` not called     | **throws**        | no                |
| `record`             | replay; `fn` not called     | call `fn`, record | yes               |
| `update`             | call `fn`, overwrite        | call `fn`, record | yes               |
| `dry-run`            | call `fn`; cassette ignored | call `fn`         | no-op             |

In `update` mode, `passthroughDuringUpdate: true` returns the live (unsanitized) value
to the caller while the cassette receives the sanitized one.

Resolution order: `mode` option → `VCR_MODE` env var (if valid) → `"playback"`.
The env var is read once when the module is first imported.

```ts
import { isVcrMode, VCR, VcrModes } from '@cptn-fizzbin/vcr';

const mode = isVcrMode(config.vcr.mode) ? config.vcr.mode : VcrModes.Playback;
const vcr = new VCR({ cassettesDir, mode });
```
