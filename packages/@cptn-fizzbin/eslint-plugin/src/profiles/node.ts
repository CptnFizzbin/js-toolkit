import { defineConfig } from "eslint/config"
import nodePlugin from "eslint-plugin-n"
import globals from "globals"

import { createProfileFactory } from "../utils/profileFactory.ts"

/**
 * A flat config that sets Node.js globals. Apply this to files that run in a Node
 * context, such as config files, build scripts, and server-side entry points.
 * @internal
 */
export const node = createProfileFactory(() => defineConfig(
  nodePlugin.configs["flat/recommended"],
  {
    name: "cptn-fizzbin/node",
    languageOptions: {
      globals: globals.node,
    },
  },
))
