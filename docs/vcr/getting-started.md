---
order: 1
---

# Getting started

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
