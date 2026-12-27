---
order: 5
---

# Testing

Part of [`@cptn-fizzbin/vcr`](index.md).

- Run `yarn test` in `packages/@cptn-fizzbin/vcr` for the package's own unit tests.
- Re-record fixtures with `VCR_MODE=update yarn test`; review the cassette diff
  for leaked secrets before committing.
- `update` never removes keys that are no longer used; delete a cassette file
  for a clean re-record.
