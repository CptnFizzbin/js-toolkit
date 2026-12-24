---
"@cptn-fizzbin/oxlint-plugin": minor
---

Add `./package-json`, an ESLint config for `package.json` recommended and style rules (`eslint-plugin-package-json`), since Oxlint cannot lint JSON. Also enable the `@eslint/js` and `typescript-eslint` recommended rules that Oxlint keeps outside its `correctness` category (`no-explicit-any`, `no-empty`, `prefer-const`, ...).
