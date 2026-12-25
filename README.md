# Cptn Fizzbin JavaScript Toolkit

A Yarn workspaces monorepo of shared TypeScript packages.

## Packages

### `@cptn-fizzbin/*`

- **`@cptn-fizzbin/api-reports`**
    - Shared API Extractor and TSDoc base configuration used by every package
      to generate consistent `package.api.md` API reports.
- **`@cptn-fizzbin/codex-docs`**
    - Codex Docs, a static documentation site generator built with React and MUI. Run
      `yarn docs:serve` to preview this repository's docs.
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

## License

Licensed under [MPL 2.0](LICENSE). You can use this library in closed-source products, but if you distribute modified versions of its files, you must make the source of those files available under the MPL. Please consider sending improvements back as a pull request!

The exceptions are `@cptn-fizzbin/api-reports`, `@cptn-fizzbin/json` and `@cptn-fizzbin/eslint-plugin`, which are licensed under the MIT License (see the `LICENSE` file in each of those packages).
