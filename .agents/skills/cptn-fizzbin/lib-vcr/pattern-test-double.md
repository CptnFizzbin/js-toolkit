# Pattern: test double behind the client's interface

Implement the real client's interface and delegate through VCR:

```ts
import path from 'node:path';
import { VCR, type VcrMode } from '@cptn-fizzbin/vcr';

interface UserDirectory {
  getUser(id: string): Promise<User>;
  listUsers(): AsyncGenerator<User>;
}

export class VcrUserDirectory implements UserDirectory {
  private readonly vcr: VCR;

  constructor(private readonly upstream: UserDirectory, mode: VcrMode) {
    this.vcr = new VCR({
      cassettesDir: path.resolve(import.meta.dirname, '__cassettes__'),
      mode
    });
  }

  use(name: string) { return this.vcr.use(name); }

  done() { return this.vcr.done(); }

  getUser(id: string): Promise<User> {
    return this.vcr.wrapAsync(
      'getUser', () => this.upstream.getUser(id), { sanitizer: scrubPii });
  }

  listUsers() {
    return this.vcr.wrapAsyncGenerator(
      'listUsers', () => this.upstream.listUsers(), { sanitizer: scrubPii });
  }
}

// In playback the upstream is never called, so CI needs no real credentials.
const directory = new VcrUserDirectory(upstream, mode);
```

The snippet is simplified: `User`, `scrubPii` and `upstream` are placeholders.
