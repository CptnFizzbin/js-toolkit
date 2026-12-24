import { createProfileFactory } from "../utils/profileFactory.ts"
import { hasDependency, readNearestPackageJson } from "../utils/projectDetection.ts"

/**
 * Detects whether the project uses React: `react` is declared as a dependency,
 * dev dependency, or peer dependency in the nearest `package.json`.
 * @public
 */
export function detectReact(): boolean {
  const cwd = process.cwd()

  const found = readNearestPackageJson(cwd)
  return found ? hasDependency(found.pkg, "react") : false
}

/**
 * A config for React and React Hooks linting. Oxlint's `react` plugin bundles
 * the hooks rules (`react/rules-of-hooks`, `react/exhaustive-deps`), so its
 * `correctness` rules cover what `eslint-plugin-react` and
 * `eslint-plugin-react-hooks` recommended do, pre-configured for the React 19
 * JSX transform (no import required in scope).
 * @internal
 */
export const react = createProfileFactory(() => {
  if (!detectReact()) return {}

  return {
    plugins: ["react"],
    settings: {
      react: {
        version: "19.0",
      },
    },
    rules: {
      "react/no-children-prop": "off",
      "react/no-unescaped-entities": "off",
      "react/react-in-jsx-scope": "off",
    },
  }
})
