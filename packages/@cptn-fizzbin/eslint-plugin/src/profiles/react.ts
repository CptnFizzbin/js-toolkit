import { fixupConfigRules } from "@eslint/compat"
import { defineConfig } from "eslint/config"
import pluginReact from "eslint-plugin-react"
import reactHooks from "eslint-plugin-react-hooks"

import { createProfileFactory } from "../utils/profileFactory.ts"
import { hasDependency, readNearestPackageJson } from "../utils/projectDetection.ts"

/**
 * Detects whether the project uses React: `react` is declared as a dependency,
 * dev dependency, or peer dependency in the nearest `package.json`.
 */
function detectReact(): boolean {
  const cwd = process.cwd()

  const found = readNearestPackageJson(cwd)
  return found ? hasDependency(found.pkg, "react") : false
}

/**
 * A flat config for React and React Hooks linting.
 * Includes `eslint-plugin-react` and `eslint-plugin-react-hooks` recommended rules,
 * pre-configured for React 19 with JSX transform (no import required in scope).
 * Spread this into your `eslint.config.ts` alongside `recommended` and `typescript`.
 * @internal
 */
export const react = createProfileFactory(() => {
  if (!detectReact()) return []

  return defineConfig(
    // eslint-plugin-react calls context methods that ESLint 10 removed, which crashes some of its rules.
    fixupConfigRules(pluginReact.configs.flat.recommended),
    reactHooks.configs.flat.recommended,
    {
      name: "cptn-fizzbin/react",
      settings: {
        react: {
          // Pinned so the lint result doesn't depend on which React version is installed.
          version: "19.0",
        },
      },
      rules: {
        "react/no-children-prop": "off",
        "react/no-unescaped-entities": "off",
        "react/react-in-jsx-scope": "off",
        "react/prop-types": "off",
      },
    },
  )
})
