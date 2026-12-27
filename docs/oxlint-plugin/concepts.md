---
order: 2
---

# Concepts

Part of [`@cptn-fizzbin/oxlint-plugin`](index.md).

**Config objects.** Each preset is one Oxlint config object; combine them via
`extends`, later entries win. `fizzbin.customize({...})` builds `recommended`
with profiles forced on/off or configured.

**Project detection.** Same as the ESLint plugin: `typescript`, `react`,
`pathAliases` and the ESM module type are detected from the nearest
`package.json` (and sibling `tsconfig.json`) above `process.cwd()`.

**JS plugins.** `no-as-unknown-as` and `prefer-alias` run as Oxlint JS plugins
(alpha upstream), referenced by package specifier so configs can be `extend`ed.
