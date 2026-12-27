---
order: 1
---

# @cptn-fizzbin/dialog-ctrl

Promise-based dialog controllers for React. A dialog is declared in the component that uses it, so it inherits that
spot's React context, and the code that opens it awaits the result:

```tsx
const confirmed = await deleteDialog.open()
if (confirmed) deleteItem()
```

The package is headless. It manages open state, results, remounting, a count of open dialogs and browser-back handling,
and leaves the dialog UI to you: any modal component that takes an `open` flag and an `onClose` callback works. Dialogs
work with no setup; render one `DialogCtrlProvider` near the root to configure them all in one place.

**Requires:** React 18 or 19.

## Installation

```sh
yarn add @cptn-fizzbin/dialog-ctrl
```

## Concepts

- **Controller** (`DialogCtrl<TReturn>`): one dialog's state. `open()` shows it and returns a promise; `close(value?)`
  hides it and resolves that promise with the value. The promise resolves with `undefined` when the dialog is
  dismissed without a value.
- **Declared locally, rendered inline.** There is no global registry, and no provider is required. The dialog renders where
  you put it, so context from the surrounding tree (themes, stores, routes) reaches it without extra wiring.

## Guides

- [Getting started](getting-started.md)
- [Controllers and hooks](controllers.md)
- [Browser back button](browser-back.md)
- [Configuration](configuration.md)
- [Testing](testing.md)
