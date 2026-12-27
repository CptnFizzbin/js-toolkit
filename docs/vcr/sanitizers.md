---
order: 3
---

# Sanitizers

Part of [`@cptn-fizzbin/vcr`](index.md).

A `Sanitizer` is called for every node of a value, starting at the root, with
the node's `path` (keys/indexes). If it returns an array or object, its
children are sanitized in turn. `subValue(value, { path? })` re-runs all
sanitizers on a value, e.g. for JSON embedded in a string:

```ts
import { defaultSanitizers, sensitiveKeySanitizer, type Sanitizer } from '@cptn-fizzbin/vcr';

const bodySanitizer: Sanitizer = {
  sanitize: (value, { path, subValue }) => {
    return path.at(-1) === 'body' && typeof value === 'string'
      ? JSON.stringify(subValue(JSON.parse(value)))
      : value;
  },
};

const vcr = new VCR({
  cassettesDir,
  sanitizers: [...defaultSanitizers, bodySanitizer,
    sensitiveKeySanitizer.create({ patterns: ['pin'], redact: (_key, v) => `len:${v.length}` })],
});
```

Passing `sanitizers` replaces `defaultSanitizers` (spread them to keep them; `[]` disables). Global (`VcrOptions.sanitizers`) run before per-call
ones, after the per-call `sanitizer` function.

## Returning live data in `update` mode

By default the sanitized value is also what `wrap*` returns while recording.
Set `passthroughDuringUpdate: true` (on `VcrOptions` or per call) to have `update` mode
return the live, unsanitized value to the caller while still writing the
sanitized value to the cassette — useful when the code under test needs the
real token/ID it just received. It has no effect in other modes.
