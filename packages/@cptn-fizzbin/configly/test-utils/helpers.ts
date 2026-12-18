/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as fs from "node:fs/promises"
import * as os from "node:os"
import * as path from "node:path"

import type { JsonValue } from "@cptn-fizzbin/json"
import YAML from "yaml"

import type { ConfiglyContext, ConfiglyLogger, LoaderOptions } from "#/index.ts"

/**
 * Serializes a JsonObject to YAML and writes it to a temporary file.
 * Returns the path to the written file for use in tests.
 * @public
 */
export const writeConfigFixture = async (data: JsonValue, prefix: string = "configly-test-"): Promise<string> => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), prefix))
  const filePath = path.join(tmpDir, "config.yaml")
  await fs.writeFile(filePath, YAML.stringify(data), "utf-8")
  return filePath
}

/** @public */
export const mocks = {
  loaderOptions: (partial: LoaderOptions = { configFiles: [] }): LoaderOptions => ({
    ...partial,
    logger: partial.logger ?? mocks.logger(),
  }),

  context: (partial: Partial<ConfiglyContext & { filePath?: string }> = {}): ConfiglyContext => ({
    ...partial,
    logger: partial.logger ?? mocks.logger(),
    emptyStringAsUndefined: partial.emptyStringAsUndefined ?? false,
  }),

  logger: (partial: Partial<ConfiglyLogger> = {}): ConfiglyLogger => {
    const noop = () => { /* no-op */ }

    return {
      info: noop,
      debug: noop,
      warn: noop,
      error: noop,
      ...partial,
    }
  },
}
