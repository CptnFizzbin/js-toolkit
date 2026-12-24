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

## Controller

| Method | Behavior |
|---|---|
| `open()` | Opens the dialog and returns a promise of its result. Throws `DialogAlreadyOpenError` if this controller's dialog is already open; that call is ignored and the open dialog is left as it was. (`useDialog` creates a controller per `open`, so it never throws.) |
| `close(value?)` | Closes the dialog and resolves the promise with `value`, or with a value staged by `save`. Safe to call repeatedly; the promise resolves once. |
| `save(value)` | Stages a result without closing, for a later `close()` with no argument. |
| `result()` | The current promise, for code that didn't call `open()`. |
| `store` | Observable open state (`getState()`, `subscribe()`), shaped for `useSyncExternalStore`. |
| `dispose()` | Stops counting a still-open dialog as open, without resolving its promise. Called for you when the owner unmounts. |

## Hooks

- **`useDialogCtrl<TReturn>()`** returns a controller that stays the same across renders and is disposed on unmount.
- **`useIsDialogOpen(ctrl)`** returns whether the dialog is open and re-renders when that changes.
- **`useDialogProps(ctrl)`** returns `{ open, onClose }`, ready to spread onto a modal component:
  `const dialogProps = useDialogProps(ctrl)`, then `<Modal {...dialogProps}>`.

### `useDialog`: reusable dialogs

For a dialog used from several places, or whose content depends on arguments, wrap it in a hook with `useDialog`. It
returns `{ open, outlet }`: call `open(props)` to show the dialog, and render `outlet` once in the component.

```tsx
import { useState } from "react"

import { useDialog, useIsDialogOpen } from "@cptn-fizzbin/dialog-ctrl"
import type { ControlledDialogProps } from "@cptn-fizzbin/dialog-ctrl"

interface RenameDialogProps extends ControlledDialogProps<string> {
  currentName: string
}

function RenameDialog({ ctrl, currentName }: RenameDialogProps) {
  const isOpen = useIsDialogOpen(ctrl)
  const [name, setName] = useState(currentName)

  return (
    <Modal open={isOpen} onClose={() => ctrl.close()}>
      <input value={name} onChange={(event) => setName(event.target.value)} />
      <button onClick={() => ctrl.close(name)}>Save</button>
    </Modal>
  )
}

export const useRenameDialog = () =>
  useDialog<string, { currentName: string }>((ctrl, props) => (
    <RenameDialog ctrl={ctrl} currentName={props.currentName} />
  ))

function Profile({ name, onRenamed }: { name: string, onRenamed: (name: string) => void }) {
  const renameDialog = useRenameDialog()

  const handleRename = async () => {
    const newName = await renameDialog.open({ currentName: name })
    if (newName) onRenamed(newName)
  }

  return (
    <>
      <button onClick={handleRename}>Rename</button>
      {renameDialog.outlet}
    </>
  )
}
```

Each `open(props)` creates and mounts a new instance with its own controller and result, so state initialized on first
render (such as a form's default values) never carries over from a previous open. Calling `open` while an instance is
still open mounts another beside it and leaves the open one untouched; an instance that has closed is unmounted when
the next one opens.

`ControlledDialogProps<TReturn>` is a ready-made props base for dialog components that take a controller. It carries
the `ctrl` and an optional `onClose` convention for your dialog component to honour: `false` to disable backdrop and
Escape dismissal, or a function to replace the default `ctrl.close()`. The package doesn't act on it itself.

## Browser back button

A modal component closes on the browser's back button with one line, `useCloseOnBrowserBack(open, onClose)`. The hook
adds a history entry while the dialog is open and removes it again however the dialog closes. With nested dialogs,
back closes only the topmost.

```tsx
function Modal({ open, onClose, children }: ModalProps) {
  useCloseOnBrowserBack(open, onClose)
  // ...render the modal
}
```

Call it once per dialog, in the modal component itself, not again in code that wraps it. Passing `undefined` as
`onClose` opts that dialog out. With a router that owns the history, give the provider a `history` (see
"Configuration").

## Configuration: `DialogCtrlProvider`

Everything configurable lives on one provider, rendered once near the root. It renders no dialogs itself.

```tsx
<DialogCtrlProvider
  history={routerDialogHistory}
  onDialogOpened={() => pauseGestures()}
  onDialogClosed={() => resumeGestures()}
  onAllDialogsClosed={() => restoreFocus()}
>
  <App />
</DialogCtrlProvider>
```

| Prop | Purpose |
|---|---|
| `history` | The `DialogHistory` dialogs use for the back button. Needed only when a router owns the browser history. Keep its identity stable. |
| `onDialogOpened` | Called each time a dialog goes from closed to open. |
| `onDialogClosed` | Called each time a dialog goes from open to closed, including one disposed while open. |
| `onAllDialogsClosed` | Called each time the last open dialog closes, so none is open any more. Runs after `onDialogClosed` for that dialog. |

All props are optional, and callbacks should keep a stable identity. Dialogs rendered outside a provider use
`window.history` and a shared default count, so they skip the provider's `history` and callbacks. Render the provider
above every dialog you want configured. A controller made with `new DialogCtrl()` also uses the shared default unless
you pass it a manager.

A `DialogHistory` is `push(state)`, `back()` and `subscribeToBack(listener)`. The package ships no router adapters. If
your router restores scroll position on navigation, use `isDialogBackGuardState(state)` to recognise the dialog
entries and skip restoring for them.

## Knowing what is open

The provider counts the dialogs open under it, so there is no need to track them yourself:

- `useOpenDialogCount()` returns how many dialogs are open.
- `useIsAnyDialogOpen()` returns whether at least one is.

To read that state without rerendering, use `useDialogManager()`. It returns one object for the provider's whole
life, so holding it never causes a render, and its methods read the current state when called:

```tsx
const dialogManager = useDialogManager()

const handleKeyDown = () => {
  if (dialogManager.isAnyDialogOpen()) return
  // ...
}
```

It offers `getOpenCount()`, `isAnyDialogOpen()`, the configured `history`, and `subscribe(listener)` for code outside
React that wants to know when the count changes.

A dialog stops counting as open when it closes, or when its owner unmounts. A controller from `useDialogCtrl` is
released when the component that created it unmounts, and the `outlet` that `useDialog` returns is released when the
component that renders it unmounts, so a dialog left open by a page that navigates away never keeps the count up.

## Testing

Controllers have no React dependency, so test logic without rendering:

```ts
const ctrl = new DialogCtrl<boolean>()
const result = ctrl.open()
ctrl.close(true)
await expect(result).resolves.toBe(true)
```

## License

Licensed under [MPL 2.0](https://github.com/CptnFizzbin/js-toolkit/blob/main/packages/@cptn-fizzbin/dialog-ctrl/LICENSE). You can use this library in closed-source products, but if you distribute modified versions of its files, you must make the source of those files available under the MPL. Please consider sending improvements back as a pull request!

## Contributing

See the toolkit's root README. By contributing, you agree that your contributions are licensed under MPL 2.0.
