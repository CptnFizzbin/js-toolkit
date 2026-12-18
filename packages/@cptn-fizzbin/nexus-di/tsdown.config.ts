/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { defineConfig } from "tsdown"

const MPL_NOTICE = `/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */`

export default defineConfig({
  entry: [
    "./src/index.ts",
    { "test-utils": "./test-utils/index.ts" },
  ],
  outDir: "./dist",
  clean: true,
  // Keep the MPL 2.0 notice at the top of every emitted file, minified or not.
  // The banner below replaces the inline copy of the notice, avoiding duplicates.
  // Nothing third-party is bundled (see `deps.neverBundle`), so no other legal comments are lost.
  outputOptions: { legalComments: "none" },
  banner: { js: MPL_NOTICE, dts: MPL_NOTICE },
  sourcemap: true,
  unbundle: true,
  format: ["esm", "cjs"],
  deps: {
    neverBundle: true,
  },
})
