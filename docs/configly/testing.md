---
order: 6
---

# Testing

Part of [`@cptn-fizzbin/configly`](index.md).

- Pass `processEnv` to `envVariables` instead of mutating `process.env`.
- Test custom providers with `parseData` and `plugins: [{ providers: [...] }]`.
- Use `parseData` to test merging and schema logic without touching the file
  system.
- To exercise file-level plugins, write YAML fixtures to a temporary
  directory and call `loadConfig`.
- The package's own tests use `writeConfigFixture` and `mocks` helpers from
  its `test-utils` folder; these are not currently part of the published
  package exports.
