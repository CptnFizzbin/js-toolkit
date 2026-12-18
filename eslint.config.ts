import checkFile from "eslint-plugin-check-file"

import toolkit from "@cptn-fizzbin/eslint-plugin"

const config = toolkit.configFactory({}, [
  // Packages are linted by their own eslint.config.ts
  { ignores: ["packages/**"] },
  // Packages are linted by their own eslint.config.ts
  { ignores: ["packages/**"] },
  {
    files: ["scripts/**/*.ts"],
    plugins: { "check-file": checkFile },
    rules: {
      "no-console": "off",
      "check-file/filename-naming-convention": [
        "error",
        {
          "**/*.{js,ts}": "KEBAB_CASE",
        },
      ],
    },
  },
])

export default config
