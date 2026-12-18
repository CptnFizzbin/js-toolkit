# Custom rule: `@cptn-fizzbin/no-as-unknown-as`

Reports `x as unknown as T` (type `problem`, no options, no auto-fix). Enabled
as `error` by the `typescript` config. Fix the real type mismatch instead of
disabling it. Standalone use:

```ts
import { plugin } from "@cptn-fizzbin/eslint-plugin"

export default [
  {
    files: ["**/*.ts"],
    plugins: { "@cptn-fizzbin": plugin },
    rules: { "@cptn-fizzbin/no-as-unknown-as": "error" },
  },
]
```
