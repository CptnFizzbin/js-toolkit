# Testing Configly-based code

- Inject env vars instead of mutating `process.env`:
  `plugins.envVariables({ processEnv: { DB_HOST: 'db.test' } })`.
- Use `parseData({ data: [base, override], schema })` to test merge/schema
  logic without files (remember file-level plugins won't run).
- Configly's own suite uses `writeConfigFixture` and `mocks` from its
  `test-utils/` folder, but that folder is **not** in the package `exports`,
  so consumers cannot import `@cptn-fizzbin/configly/test-utils`. Write YAML
  fixtures to a temp dir yourself. A minimal equivalent of
  `writeConfigFixture`:

```ts
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import YAML from 'yaml';
import { loadConfig, plugins } from '@cptn-fizzbin/configly';

const writeConfigFixture = async (data: unknown) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'config-test-'));
  const file = path.join(dir, 'config.yaml');
  await fs.writeFile(file, YAML.stringify(data), 'utf-8');
  return file;
};

it('reads DB host from env', async () => {
  const file = await writeConfigFixture({ db: { host: '${DB_HOST:-localhost}' } });

  const config = await loadConfig({
    configFiles: [file],
    plugins: [plugins.envVariables({ processEnv: { DB_HOST: 'db.test' } })],
  });

  expect(config).toEqual({ db: { host: 'db.test' } });
});
```

To test token providers without a server, use `parseData` with a
fake provider.

To unit-test a custom plugin, call its hooks directly with a context
object:
`{ logger: { info() {}, debug() {}, warn() {}, error() {} }, emptyStringAsUndefined: false }`.
