/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/// <reference types="vitest/config" />
import path from "node:path"

import { swc } from "@rollup/plugin-swc"
import { defineConfig, withFilter } from "vite"

const __dirname = path.dirname(new URL(import.meta.url).pathname)

export default defineConfig({

  plugins: [
    withFilter(
      swc({
        swc: {
          jsc: {
            parser: {
              syntax: "typescript",
              decorators: true,
            },
            transform: {
              decoratorVersion: "2023-11",
            },
          },
        },
      }),
      // Only run this transform if the file contains a decorator.
      { transform: { code: "@" } },
    ),
  ],

  test: {
    projects: [
      "packages/@cptn-fizzbin/*",
    ],
  },
})
