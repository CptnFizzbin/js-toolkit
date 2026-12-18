import toolkit from "@cptn-fizzbin/eslint-plugin"

const config = toolkit.configFactory({}, [
  {
    files: ["scripts/**/*.ts"],
    rules: {
      "no-console": "off",
      "check-file/filename-naming-convention": [
        "error", {
          "**/*.{js,ts}": "KEBAB_CASE",
        },
      ],
    },
  },
])

export default config
