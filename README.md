# Cptn Fizzbin JavaScript Toolkit

A Yarn workspaces monorepo of shared TypeScript packages.

## Packages

### `@cptn-fizzbin/*`

- **`@cptn-fizzbin/api-reports`**
    - Shared API Extractor and TSDoc base configuration used by every package
      to generate consistent `package.api.md` API reports.
- **`@cptn-fizzbin/configly`**
    - YAML configuration loader and validator, with schema validation and
      deep-merge support.
- **`@cptn-fizzbin/dialog-ctrl`**
    - Promise-based, locally declared dialog controllers for React.
- **`@cptn-fizzbin/eslint-plugin`**
    - Common ESLint rule configurations shared across projects.
- **`@cptn-fizzbin/json`**
    - Shared JSON value and structure TypeScript types used across other
      packages.
- **`@cptn-fizzbin/nexus-di`**
    - A dependency injection / inversion-of-control framework for Node
      applications.
- **`@cptn-fizzbin/vcr`**
    - A testing tool for recording and replaying black-box interactions, used to
      keep integration tests fast and deterministic.

