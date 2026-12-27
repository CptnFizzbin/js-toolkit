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

## Quick start

Create a controller with `useDialogCtrl`, render your modal from it, and await `ctrl.open()`.

```tsx
import { useDialogCtrl, useIsDialogOpen } from "@cptn-fizzbin/dialog-ctrl"

function DeleteButton({ onConfirmed }: { onConfirmed: () => void }) {
  const ctrl = useDialogCtrl<boolean>()
  const isOpen = useIsDialogOpen(ctrl)

  const handleClick = async () => {
    if (await ctrl.open()) onConfirmed()
  }

  return (
    <>
      <button onClick={handleClick}>Delete</button>
      <Modal open={isOpen} onClose={() => ctrl.close()}>
        <p>Delete this item?</p>
        <button onClick={() => ctrl.close(false)}>Cancel</button>
        <button onClick={() => ctrl.close(true)}>Delete</button>
      </Modal>
    </>
  )
}
```

`Modal` stands for whatever dialog component your UI library provides.

## Guides

- [Controllers and hooks](controllers.md)
- [Browser back button](browser-back.md)
- [Configuration](configuration.md)
- [Testing](testing.md)
