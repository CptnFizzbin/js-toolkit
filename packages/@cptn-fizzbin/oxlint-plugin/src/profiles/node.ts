import { createProfileFactory } from "../utils/profileFactory.ts"

/**
 * A config that sets Node.js globals and enables Oxlint's `node` plugin. Apply
 * this to files that run in a Node context, such as config files, build
 * scripts, and server-side entry points.
 * @internal
 */
export const node = createProfileFactory(() => ({
  plugins: ["node"],
  env: {
    node: true,
  },
}))
