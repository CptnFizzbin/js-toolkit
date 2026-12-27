---
order: 4
---

# Configuration

Part of [`@cptn-fizzbin/dialog-ctrl`](index.md).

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
