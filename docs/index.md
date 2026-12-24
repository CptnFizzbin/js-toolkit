# Cptn Fizzbin JavaScript Toolkit

A Yarn workspaces monorepo of shared TypeScript packages.
All packages are published under the `@cptn-fizzbin` scope.

## Packages

### Application frameworks

| Package                                                    | Purpose                                                       |
|------------------------------------------------------------|---------------------------------------------------------------|
| [`@cptn-fizzbin/nexus-di`](nexus-di/index.md)                 | Dependency injection / inversion-of-control framework for Node |
| [`@cptn-fizzbin/nexus-di-express`](nexus-di-express.md) | Express middleware for Nexus DI                                |
| [`@cptn-fizzbin/configly`](configly.md)                 | YAML configuration loader and validator                        |
| [`@cptn-fizzbin/tasker`](tasker.md)                     | Task scheduler and runner for Node applications                |

### Utilities

| Package                                            | Purpose                                                   |
|----------------------------------------------------|-----------------------------------------------------------|
| [`@cptn-fizzbin/errors`](errors.md)             | Helpers for working with unknown thrown values and errors |
| [`@cptn-fizzbin/json`](json.md)                 | JSON types, type guards, and deep-traversal utilities     |
| [`@cptn-fizzbin/vcr`](vcr.md)                   | Record and replay interactions in integration tests       |

### Build and release tooling

| Package                                              | Purpose                                                  |
|------------------------------------------------------|----------------------------------------------------------|
| [`@cptn-fizzbin/eslint-plugin`](eslint-plugin.md) | Shared ESLint configurations and custom rules            |
| [`@cptn-fizzbin/oxlint-plugin`](oxlint-plugin.md) | Oxlint port of the shared ESLint configurations and rules |
| [`@cptn-fizzbin/api-reports`](api-reports.md)     | Shared API Extractor and TSDoc base configuration        |
| [`@cptn-fizzbin/codex-docs`](codex-docs.md)     | Codex Docs: static documentation site generator                       |

## Agent skills

Each runtime and ESLint package has a matching agent skill under `.agents/skills/cptn-fizzbin/<package>/SKILL.md`
(Nexus DI packages share the `nexus-di` skill) so coding agents can use
these packages correctly. `@cptn-fizzbin/api-reports` has no skill.