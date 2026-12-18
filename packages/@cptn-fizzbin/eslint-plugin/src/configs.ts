import { browser } from "./configs/browser.ts"
import { codestyle } from "./configs/codestyle.ts"
import { imports } from "./configs/imports.ts"
import { node } from "./configs/node.ts"
import { pathAliases } from "./configs/pathAliases.ts"
import { react } from "./configs/react.ts"
import { recommended } from "./configs/recommended.ts"
import { typescript } from "./configs/typescript.ts"

/** @public */
export const configs = {
  browser,
  codestyle,
  imports,
  node,
  pathAliases,
  react,
  recommended,
  typescript,
}

export { createRecommendedConfig } from "./configs/recommended.ts"
export {
  detectModuleType,
  detectPathAliases,
  detectPrettier,
  detectReact,
  detectTypescript,
  type ModuleType,
} from "./utils/projectDetection.ts"
