# Provider tokens (`$!provider{ref}`)

```
$!p{ref}           required — throws when missing or empty
$!?p{ref}          optional — undefined (whole value) / '' (embedded)
$!p{ref:-d}        default when missing or empty
$!p{ref:!d}        default only when missing (empty string kept)
$!p{ref|int}       cast int | bool | string (whole-value tokens only)
${VAR} / $VAR      aliases of $!env{VAR}
\$!p{x} / \${X}    escapes → literal text
```

## Grammar

```
token   ::= "$!" "?"? provider "{" ref default? cast? "}"
alias   ::= "${" ref default? cast? "}"      (= $!env{…})
legacy  ::= "$" NAME                         (= $!env{NAME}; no default/cast)
default ::= ":-" text | ":!" text
cast    ::= "|" ( "int" | "bool" | "string" )
```

| Provider returns | `$!p{r}` | `$!?p{r}`                          | `$!p{r:-d}` | `$!p{r:!d}` |
|------------------|----------|------------------------------------|-------------|-------------|
| nullish          | throws   | `undefined` (whole) / `''` (embedded) | `d`      | `d`         |
| `''`             | throws   | `''`                               | `d`         | `''`        |
| `v`              | `v`      | `v`                                | `v`         | `v`         |

- Defaults are cast like any value. A cast on an embedded token, an unknown
  cast, an unknown provider, an unterminated `$!name{` or an empty ref throws
  `Cannot resolve config value at "<key path>": …` (never with a secret value).
  A bare `$!` stays literal.
- Escapes: `\` inside a token body escapes the next char; `\$!x{…}` / `\${…}`
  are literal tokens; `\\` before a token is a literal backslash + resolved
  token. Trailing lone `\` in a token is an error.
- Only string values (not keys) are scanned; resolved values are never
  re-scanned. Resolution is sequential and runs after every `parseValue`.

## Custom providers

Register through `ConfiglyPluginObject.providers`
(`ConfiglyProvider`: `name`, `resolve(ref, { …ctx, path })` returning
`string | null | undefined`, optional `beforeResolve`/`afterResolve`,
optional `allowEmpty`). Duplicate names throw; a provider named `env`
replaces the built-in one.

```ts
{ providers: [{ name, resolve(ref, { path, logger }) { /* … */ } }] }
```
