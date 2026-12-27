---
order: 3
---

# Browser back button

Part of [`@cptn-fizzbin/dialog-ctrl`](index.md).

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
[Configuration](configuration.md)).
