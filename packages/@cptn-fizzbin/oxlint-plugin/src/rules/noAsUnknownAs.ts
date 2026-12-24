import type { Rule } from "eslint"

/**
 * Disallows `x as unknown as T` type assertions.
 * Chaining through `unknown` bypasses TypeScript's assignability checks entirely,
 * masking real type mismatches instead of surfacing them for a proper fix.
 * @public
 */
export const noAsUnknownAs: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow `as unknown as T` type assertions.",
    },
    schema: [],
    messages: {
      noAsUnknownAs: "Do not use `as unknown as` to force a type assertion. Fix the underlying type mismatch instead.",
    },
  },
  create(context) {
    return {
      "TSAsExpression[expression.type='TSAsExpression'][expression.typeAnnotation.type='TSUnknownKeyword']"(node: Rule.Node) {
        context.report({
          node,
          messageId: "noAsUnknownAs",
        })
      },
    }
  },
}
