---
"@cptn-fizzbin/errors": patch
---

`stringifyError` now renders a self-referencing or circular `cause` as `[cyclical reference]` instead of overflowing the stack.
