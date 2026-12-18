import type { TSESTree } from "@typescript-eslint/utils"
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
      TSAsExpression(node: TSESTree.TSAsExpression) {
        if (
          node.expression.type === "TSAsExpression"
          && node.expression.typeAnnotation.type === "TSUnknownKeyword"
        ) {
          context.report({
            node,
            messageId: "noAsUnknownAs",
          })
        }
      },
    }
  },
}
