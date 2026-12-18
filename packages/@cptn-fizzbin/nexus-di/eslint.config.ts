/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import fizzbin from "@cptn-fizzbin/eslint-plugin"
import type { Linter } from "eslint"
// eslint-plugin-headers ships no type declarations.
// @ts-expect-error TS7016
import headers from "eslint-plugin-headers"

const config: Linter.Config[] = [
  ...fizzbin.configFactory({
    pathAliases: true,
  }),
  {
    files: ["**/*.test.*"],
    rules: {
      "no-console": "off",
      "max-classes-per-file": "off",
    },
  },
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}"],
    plugins: { headers },
    rules: {
      // Requires the MPL 2.0 notice (see LICENSE) at the top of every source file.
      "headers/header-format": ["error", {
        source: "string",
        style: "jsdoc",
        blockPrefix: "! This Source Code Form is subject to the terms of the Mozilla Public\n",
        content: [
          "License, v. 2.0. If a copy of the MPL was not distributed with this",
          "file, You can obtain one at https://mozilla.org/MPL/2.0/.",
        ].join("\n"),
        blockSuffix: " ",
        trailingNewlines: 2,
      }],
    },
  },
]

export default config
