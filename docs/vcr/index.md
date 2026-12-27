---
order: 1
---

# @cptn-fizzbin/vcr

`@cptn-fizzbin/vcr` ("Verify, Cache, Replay") records the return values of
arbitrary function calls — HTTP client calls, generators, random IDs,
timestamps — into JSON *cassette* files and replays them on later runs. Tests
that depend on external services can then run deterministically, offline and
without credentials in CI. Unlike network-level tools such as Nock, it is
transport-agnostic: you choose which calls to wrap and under which key.

## Installation

```bash
yarn add -D @cptn-fizzbin/vcr
```

| Requirement | Value |
|---|---|
| Module format | ESM only |
| Node.js | `^22.24.0 \|\| ^24.22.1 \|\| >=26.12.1` |
| Dependencies | `@cptn-fizzbin/json` (installed automatically) |
| Peer dependencies | none |

## Guides

- [Getting started](getting-started.md)
- [Concepts and modes](concepts.md)
- [Sanitizers](sanitizers.md)
- [Recording a client](recording-a-client.md)
- [Testing](testing.md)
- [API overview](api.md)

## Source

`packages/@cptn-fizzbin/vcr`
