# @cptn-fizzbin/api-reports

Shared [API Extractor](https://api-extractor.com/) and TSDoc base configuration
for `@cptn-fizzbin` packages. It contains no runtime code: packages extend its
two JSON files so that `api-extractor` writes a `package.api.md` report of the
package's public API. The report is committed, reviewed in merge requests, and
checked in CI so that API changes are always intentional.

Source: `packages/@cptn-fizzbin/api-reports`

## Installation

```sh
yarn add -D @cptn-fizzbin/api-reports @microsoft/api-extractor
```

The package has no peer dependencies. `@microsoft/api-extractor` is required to
run the reports (packages in this repo use `^7.59.3`).

## Getting started

1. Add `api-extractor.json` at the package root:

    ```json
    {
      "$schema": "https://developer.microsoft.com/json-schemas/api-extractor/v7/api-extractor.schema.json",
      "extends": "@cptn-fizzbin/api-reports/api-extractor-base.json",
      "mainEntryPointFilePath": "<projectFolder>/dist/index.d.mts"
    }
    ```

2. Add `tsdoc.json` at the package root:

    ```json
    {
      "$schema": "https://developer.microsoft.com/json-schemas/tsdoc/v0/tsdoc.schema.json",
      "extends": ["@cptn-fizzbin/api-reports/tsdoc-base.json"]
    }
    ```

3. Add scripts to `package.json`:

    ```json
    {
      "scripts": {
        "build:api-report": "yarn api-report --local",
        "api-report": "yarn build && api-extractor run",
        "api-report:check": "api-extractor run",
        "api-report:fix": "yarn build:api-report"
      }
    }
    ```

4. Generate and commit the report:

    ```sh
    yarn build:api-report
    ```

From the repository root, `yarn build:api-reports` regenerates the reports for
every non-private workspace.

## Concepts

**API report.** `package.api.md` is a Markdown file with a TypeScript block
listing every exported declaration and its release tag. Reviewers read its
diff to spot API changes.

**Local vs. check mode.** `api-extractor run --local` rewrites the committed
report. Without `--local`, a difference between the build output and the
committed report fails the run — that is the CI check (`api-report:check`).

**Release tags.** Every exported declaration needs a TSDoc release tag such as
`/** @public */` or `/** @internal */`. Extractor messages default to
`error`, so missing tags and other `ae-*` problems fail the run.

**Forgotten exports.** Types reachable from the public API but not exported are
listed in the report with an `ae-forgotten-export` warning comment.

## Configuration reference

### `api-extractor-base.json`

| Setting | Value |
|---------|-------|
| `mainEntryPointFilePath` | `<projectFolder>/types/src/index.d.ts` (override per package) |
| `bundledPackages` | `[]` |
| `newlineKind` | `lf` |
| `compiler.skipLibCheck` | `true` |
| `apiReport.enabled` | `true` |
| `apiReport.reportFileName` | `package` (→ `package.api.md`) |
| `apiReport.reportFolder` | `<projectFolder>` |
| `apiReport.reportTempFolder` | `<projectFolder>/node_modules/.tmp/api-extractor/` |
| `apiReport.includeForgottenExports` | `true` |
| `docModel.enabled` | `false` |
| `dtsRollup.enabled` | `false` |
| `tsdocMetadata.enabled` | `false` |
| `messages.compilerMessageReporting.default` | `logLevel: none` |
| `messages.extractorMessageReporting.default` | `logLevel: error` (`ae-wrong-input-file-type`: `none`) |
| `messages.tsdocMessageReporting.default` | `logLevel: error` (`tsdoc-at-sign-in-word`: `none`) |

### `tsdoc-base.json`

Extends `@microsoft/api-extractor/extends/tsdoc-base.json` and adds `@default`
as a supported block tag (alongside the standard `@defaultValue`).

## Testing

There is nothing to test in this package itself (`build`, `tsc`, and `test`
scripts are no-ops). Only its `package.json` is linted (`yarn package-json`);
Oxlint does not lint the other JSON files. Consumers validate their reports with `yarn api-report:check`.
