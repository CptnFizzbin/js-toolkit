---
"@cptn-fizzbin/oxlint-plugin": patch
---

Match the ESLint plugin more closely: enable the `@eslint/js` and `typescript-eslint` recommended rules that Oxlint keeps outside its `correctness` category (`no-explicit-any`, `no-empty`, `prefer-const`, ...), and turn off the type-checked-only rules the ESLint plugin never enabled (`no-floating-promises`, `unbound-method`, ...).
