/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** @internal */
export type TokenCast = "int" | "bool" | "string"

/** @internal */
export interface TokenDefault {
  text: string
  /** `:-` also applies to empty values; `:!` only to missing ones. */
  whenEmpty: boolean
}

/** @internal */
export interface Token {
  type: "token"
  provider: string
  ref: string
  optional: boolean
  default?: TokenDefault
  cast?: TokenCast
}

/** @internal */
export interface LiteralSegment {
  type: "literal"
  text: string
}

/** @internal */
export type Segment = LiteralSegment | Token

/** @internal */
export class TokenSyntaxError extends Error {}

const PROVIDER_START = /^\$!(\??)([A-Za-z][A-Za-z0-9_-]*)\{/
const LEGACY_NAME = /^\$([A-Z_][A-Z0-9_]*)/
const CASTS: readonly string[] = ["int", "bool", "string"]

interface ParsedBody {
  ref: string
  default?: TokenDefault
  cast?: TokenCast
  end: number
}

/**
 * Parses the body of a token starting right after its opening `{`. Returns
 * `undefined` when no closing `}` exists.
 */
const parseBody = (input: string, start: number): ParsedBody | undefined => {
  let i = start
  let ref = ""
  let defaultText: string | undefined
  let whenEmpty = false
  let castText: string | undefined
  let part: "ref" | "default" | "cast" = "ref"

  const append = (text: string) => {
    if (part === "ref") ref += text
    else if (part === "default") defaultText = (defaultText ?? "") + text
    else castText = (castText ?? "") + text
  }

  while (i < input.length) {
    const ch = input[i]

    if (ch === "\\") {
      if (i + 1 >= input.length) {
        throw new TokenSyntaxError("trailing backslash in token")
      }
      append(input[i + 1])
      i += 2
      continue
    }

    if (ch === "}") {
      return buildBody(ref, defaultText, whenEmpty, castText, i + 1)
    }

    if (ch === "|") {
      if (part === "cast") throw new TokenSyntaxError("unexpected \"|\" after cast")
      part = "cast"
      castText = ""
      i++
      continue
    }

    if (part === "ref" && ch === ":" && (input[i + 1] === "-" || input[i + 1] === "!")) {
      whenEmpty = input[i + 1] === "-"
      defaultText = ""
      part = "default"
      i += 2
      continue
    }

    append(ch)
    i++
  }

  return undefined
}

const buildBody = (
  ref: string,
  defaultText: string | undefined,
  whenEmpty: boolean,
  castText: string | undefined,
  end: number,
): ParsedBody => {
  if (ref === "") throw new TokenSyntaxError("missing reference")

  if (castText !== undefined && !CASTS.includes(castText)) {
    throw new TokenSyntaxError(`unknown cast "${castText}" (expected int, bool or string)`)
  }

  return {
    ref,
    default: defaultText === undefined ? undefined : { text: defaultText, whenEmpty },
    cast: castText as TokenCast | undefined,
    end,
  }
}

interface TokenMatch {
  token: Token
  end: number
}

/**
 * Tries to read a token starting at `input[index]` (which must be `$`).
 * Returns `undefined` when the text there is not shaped like a token.
 */
const matchTokenAt = (input: string, index: number): TokenMatch | undefined => {
  const rest = input.slice(index)

  const providerMatch = PROVIDER_START.exec(rest)
  if (providerMatch) {
    const body = parseBody(input, index + providerMatch[0].length)
    if (!body) {
      throw new TokenSyntaxError(`unterminated token "${providerMatch[0]}"`)
    }
    return {
      token: {
        type: "token",
        provider: providerMatch[2],
        optional: providerMatch[1] === "?",
        ref: body.ref,
        default: body.default,
        cast: body.cast,
      },
      end: body.end,
    }
  }

  if (rest.startsWith("${")) {
    const body = parseBody(input, index + 2)
    if (!body) return undefined
    return {
      token: { type: "token", provider: "env", optional: false, ref: body.ref, default: body.default, cast: body.cast },
      end: body.end,
    }
  }

  const legacy = LEGACY_NAME.exec(rest)
  if (legacy) {
    return {
      token: { type: "token", provider: "env", optional: false, ref: legacy[1] },
      end: index + legacy[0].length,
    }
  }

  return undefined
}

const isEscapableStart = (input: string, index: number): boolean => {
  const rest = input.slice(index)
  return PROVIDER_START.test(rest) || rest.startsWith("${")
}

/** End index of the escapable token at `index`; falls back to just past `$` if it is malformed. */
const escapedTokenEnd = (input: string, index: number): number => {
  try {
    return matchTokenAt(input, index)?.end ?? index + 1
  } catch {
    return index + 1
  }
}

const isTokenStart = (input: string, index: number): boolean =>
  isEscapableStart(input, index) || LEGACY_NAME.test(input.slice(index))

/**
 * Splits a string into literal text and tokens.
 *
 * @throws TokenSyntaxError for malformed tokens
 * @internal
 */
export const parseSegments = (input: string): Segment[] => {
  const segments: Segment[] = []
  let literal = ""
  let i = 0

  const flush = () => {
    if (literal !== "") segments.push({ type: "literal", text: literal })
    literal = ""
  }

  while (i < input.length) {
    const ch = input[i]

    if (ch === "\\") {
      // `\\` directly before a token is a literal backslash; the token still resolves.
      if (input[i + 1] === "\\" && isTokenStart(input, i + 2)) {
        literal += "\\"
        i += 2
        continue
      }

      if (isEscapableStart(input, i + 1)) {
        const end = escapedTokenEnd(input, i + 1)
        literal += input.slice(i + 1, end)
        i = end
        continue
      }

      literal += ch
      i++
      continue
    }

    if (ch === "$") {
      const match = matchTokenAt(input, i)
      if (match) {
        flush()
        segments.push(match.token)
        i = match.end
        continue
      }
    }

    literal += ch
    i++
  }

  flush()

  if (segments.length > 1) {
    for (const segment of segments) {
      if (segment.type === "token" && segment.cast) {
        throw new TokenSyntaxError("a cast is only allowed when the token is the whole value")
      }
    }
  }

  return segments
}
