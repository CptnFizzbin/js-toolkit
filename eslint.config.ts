// ESLint only lints package.json files here; everything else is Oxlint's (oxlint.config.ts).
// ESLint finds this config from every workspace.
import packageJson from "@cptn-fizzbin/oxlint-plugin/package-json"
import { defineConfig } from "eslint/config"

export default defineConfig(
  ...packageJson,
  {
    // Templates carry a <PACKAGE_NAME> placeholder that `yarn new` fills in
    files: ["packages/@template/*/package.json"],
    rules: {
      "package-json/valid-repository-directory": "off",
    },
  },
)
