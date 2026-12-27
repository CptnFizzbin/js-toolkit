---
order: 3
---

# Configuration

Part of [`@cptn-fizzbin/eslint-plugin`](index.md).

There are no options. To change a preset, add a config after it, or call
`createRecommendedConfig(moduleType)` instead of spreading `recommended` to
force the module type.

Scope `browser` and `node` to file globs yourself. Each is a one-element array:

```ts
import fizzbin from "@cptn-fizzbin/eslint-plugin"

const [browser] = fizzbin.browser
const [node] = fizzbin.node

export default [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
  { ...browser, files: ["src/client/**"] },
  { ...node, files: ["src/server/**", "*.config.ts"] },
]
```

**Path aliases.** Aliases come from `#`-prefixed `package.json` `imports` and
`tsconfig.json` `compilerOptions.paths`; `package.json` wins on conflicts.
Define them in `package.json` only.

**Type-aware linting.** `typescript` and `browser` set `projectService: true`,
so each linted TypeScript file must be part of a `tsconfig.json`.

## Testing

This repository lints with [`@cptn-fizzbin/oxlint-plugin`](../oxlint-plugin/index.md),
including this package, so the presets are only exercised by its unit tests.
