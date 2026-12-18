import type { ContextBuilder } from "./contextBuilder.ts"

/**
 * A registration callback that adds a cohesive group of services to a builder. Call it with the
 * builder: `userServices(builder)`.
 * @public
 */
export type ContextProvider<TScopes extends string> = (ctx: ContextBuilder<TScopes>) => void
