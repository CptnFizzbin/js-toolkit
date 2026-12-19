---
"@cptn-fizzbin/eslint-plugin": minor
---

`imports` now reads the `#`-prefixed path aliases from the project's `package.json` `imports` (and `tsconfig.json` `paths`) and configures `import-x` to treat them as internal imports, ordering them with the `internal` group.
