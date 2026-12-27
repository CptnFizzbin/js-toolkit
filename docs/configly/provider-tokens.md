---
order: 4
---

# Provider tokens

Part of [`@cptn-fizzbin/configly`](index.md).

String values can reference external sources with `$!provider{ref}` tokens.
Configly owns the grammar; a provider only turns a `ref` into a string.

```
token   ::= "$!" "?"? provider "{" ref default? cast? "}"
alias   ::= "${" ref default? cast? "}"      (same as $!env{…})
legacy  ::= "$" NAME                         (same as $!env{NAME}; no default/cast)
default ::= ":-" text | ":!" text
cast    ::= "|" ( "int" | "bool" | "string" )
```

| Provider returns | `$!p{r}` | `$!?p{r}` | `$!p{r:-d}` | `$!p{r:!d}` |
|---|---|---|---|---|
| nullish (`null`/`undefined`) | throws | `undefined`, or `''` when embedded | `d` | `d` |
| `''` | throws | `''` | `d` | `''` |
| `v` | `v` | `v` | `v` | `v` |

- `:-` applies to nullish **or empty** values; `:!` only to nullish ones.
- A cast converts a whole-value token (`$!secret{db#port:-5432|int}` → number);
  a cast on a token embedded in a larger string is an error. Defaults are cast
  too.
- Defaults cover only "missing". Auth, permission and network failures always
  throw.
- Inside a token body `\` escapes the next character (`\}`, `\|`, `\:`, `\\`).
  A literal token is written `\$!secret{x#y}` or `\${VAR}`; `\\` before a token
  gives a literal backslash and the token still resolves. YAML double-quoted
  scalars need `"\\$!…"`.
- A malformed `$!name{…}` (bad cast, unknown provider, unterminated, …) throws
  and names the config key path. A bare `$!` stays literal. Error messages
  never contain secret values.
- Tokens resolve **after** every `parseValue` plugin, regardless of order,
  so tokens produced by other plugins resolve too. Only string values (not
  keys) are scanned, resolution is sequential in config order, and resolved
  values are never re-scanned.

### Writing a provider

Register providers through plugins; names must be unique (a provider named
`env` replaces the built-in one).

```ts
import type { ConfiglyPluginObject } from '@cptn-fizzbin/configly';

const secretsFile = (secrets: Record<string, string>): ConfiglyPluginObject => {
  return {
    providers: [{
      name: 'secrets',
      // string | null | undefined (or a promise of one); null/undefined = missing
      resolve: (ref, { path, logger }) => secrets[ref],
      beforeResolve: () => {/* once per load, before any value */},
      afterResolve: () => {/* once per load, in a finally block */},
    }],
  };
};
```

`resolve` throws for anything other than "missing". Never log or throw secret
values.
