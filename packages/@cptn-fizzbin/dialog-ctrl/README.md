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

## Documentation

Controllers and hooks, the browser back button, provider configuration and testing are covered in the
[full documentation](https://cptnfizzbin.github.io/js-toolkit/utilities/dialog-ctrl/).

## License

Licensed under [MPL 2.0](https://github.com/CptnFizzbin/js-toolkit/blob/main/packages/@cptn-fizzbin/dialog-ctrl/LICENSE). You can use this library in closed-source products, but if you distribute modified versions of its files, you must make the source of those files available under the MPL. Please consider sending improvements back as a pull request!

## Contributing

See the toolkit's root README. By contributing, you agree that your contributions are licensed under MPL 2.0.
