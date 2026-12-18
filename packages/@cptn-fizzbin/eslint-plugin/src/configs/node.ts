import type { ConfigObject } from "@eslint/core"
import globals from "globals"

/**
 * A flat config that sets Node.js globals. Apply this to files that run in a Node
 * context, such as config files, build scripts, and server-side entry points.
 * @public
 */
export const node: readonly ConfigObject[] = [
  {
    name: "@cptn-fizzbin/eslint-plugin/node",
    languageOptions: {
      globals: globals.node,
    },
  },
]
