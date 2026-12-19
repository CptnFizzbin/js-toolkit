/** Thrown by `DialogCtrl.open()` when the dialog is already open. @public */
export class DialogAlreadyOpenError extends Error {
  constructor() {
    super("DialogCtrl.open() was called while the dialog is already open")
    this.name = "DialogAlreadyOpenError"
  }
}
