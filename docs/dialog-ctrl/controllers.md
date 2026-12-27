---
order: 2
---

# Controllers and hooks

Part of [`@cptn-fizzbin/dialog-ctrl`](index.md).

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

export const useRenameDialog = () => {
  return useDialog<string, { currentName: string }>((ctrl, props) => {
    return (
      <RenameDialog ctrl={ctrl} currentName={props.currentName} />
    )
  })
}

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
