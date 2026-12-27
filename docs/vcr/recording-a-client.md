---
order: 4
---

# Recording a client

Part of [`@cptn-fizzbin/vcr`](index.md).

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
