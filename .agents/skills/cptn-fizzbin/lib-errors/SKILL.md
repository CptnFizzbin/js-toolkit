---
name: lib-errors
description: Normalize and format unknown thrown values with @cptn-fizzbin/errors. Use when writing catch blocks, logging errors, rethrowing non-Error throws, checking error shapes across IPC/JSON boundaries, or when working with ErrorLike, isError, isErrorLike, toError, toErrorLike, getErrorMessage, stringifyError or ErrorUtils.
---

# Errors

Tiny, dependency-free helpers that turn whatever was thrown (`unknown`) into
something safe to log, inspect or rethrow.

## Installation

```bash
yarn add @cptn-fizzbin/errors
```

## Quick start

```ts
import {
  getErrorMessage,
  stringifyError,
  toError,
  toErrorLike
} from '@cptn-fizzbin/errors';

try {
  await syncUsers();
} catch (thrown) {
  logger.error(stringifyError(toErrorLike(thrown)));
  // Passing `toError(thrown)` as `cause` keeps the chain so it is logged upstream.
  throw new Error(
    `User sync failed: ${getErrorMessage(thrown)}`, { cause: toError(thrown) });
}
```

## When to read what

- [api.md](api.md) — signature and behaviour table for every export. Load when choosing or calling a helper.
- [gotchas.md](gotchas.md) — pitfalls (stack handling, `UnknownError`, cause cycles). Load before writing catch/rethrow logic.
