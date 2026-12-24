import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Chip from "@mui/material/Chip"
import ToggleButton from "@mui/material/ToggleButton"
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup"
import { useEffect, useState } from "react"

import { createPage, Divider, Prose } from "@cptn-fizzbin/codex-docs/ui"

const CATEGORIES = ["All", "Frameworks", "Utilities", "Tooling"]

interface Package {
  id: string
  category: string
  /** Its documentation, relative to the site's base. */
  route: string
  summary: string
  highlights: string[]
  install: string
  example?: string
}

const PACKAGES: Package[] = [
  {
    id: "nexus-di",
    category: "Frameworks",
    route: "frameworks/nexus-di/",
    summary: "A lightweight, type-safe dependency injection container. Services are described once as typed refs, built lazily on first use and cached for the life of the context.",
    highlights: [
      "Factories and dependencies bundled into typed service refs",
      "Scopes stop long-lived services depending on short-lived ones",
      "Cleanup hooks run when the context is disposed",
    ],
    install: "yarn add @cptn-fizzbin/nexus-di",
    example: `const dbRef = createServiceRef({
  id: "db",
  factory: () => new Database(process.env.DATABASE_URL),
  cleanup: (db) => db.close(),
})

const ctx = new ContextBuilder().add(dbRef).build()

ctx.resolve(dbRef).query("SELECT 1")
await ctx.cleanup()`,
  },
  {
    id: "nexus-di-express",
    category: "Frameworks",
    route: "frameworks/nexus-di-express/",
    summary: "Express middleware that builds a Nexus DI context for every request, so route handlers resolve services from the request rather than a global container.",
    highlights: [
      "The context is attached as req.ctx",
      "Express.Request is typed for you",
      "Request scopes are configured with one type declaration",
    ],
    install: "yarn add @cptn-fizzbin/nexus-di-express @cptn-fizzbin/nexus-di express",
    example: `app.use(nexusDiContext((req) => new ContextBuilder()
  .add(requestIdRef, { id: req.get("x-request-id") })
  .add(UserService.ref)
  .build()))

app.get("/users", (req, res) => {
  res.json(req.ctx.resolve(UserService.ref).findAll())
})`,
  },
  {
    id: "configly",
    category: "Frameworks",
    route: "frameworks/configly/",
    summary: "A YAML configuration loader for Node services. It deep-merges files, runs them through plugins and can validate the result.",
    highlights: [
      "Later files override earlier ones",
      "Environment variables, per-service overrides and file paths",
      "Typed validation with any Standard Schema library, such as Zod",
    ],
    install: "yarn add @cptn-fizzbin/configly",
    example: `db:
  url: postgres://db.example.com
  port: 5432
  username: $!?env{DB_USERNAME}
  password: $!?env{DB_PASSWORD}

vcr:
  mode: \${VCR_MODE:-playback}`,
  },
  {
    id: "tasker",
    category: "Frameworks",
    route: "frameworks/tasker/",
    summary: "A scheduler for recurring background tasks. Each run is claimed in shared storage, so only one of several application instances runs it.",
    highlights: [
      "Fixed intervals or cron expressions",
      "SQL storage through Knex, in-memory storage for tests",
      "Run a single task by hand with runTask",
    ],
    install: "yarn add @cptn-fizzbin/tasker",
    example: `const tasks = new TaskService({ storage, checkInterval: { seconds: 30 } })

tasks.add({
  taskId: "nightly-report",
  frequency: { cron: "0 2 * * *" },
  timeout: { minutes: 30 },
  run: async () => generateNightlyReport(),
})

tasks.start()`,
  },
  {
    id: "errors",
    category: "Utilities",
    route: "utilities/errors/",
    summary: "Dependency-free helpers for thrown values. A catch block receives unknown, and these narrow, normalize and format it.",
    highlights: [
      "Read a message from anything that was thrown",
      "Normalize to Error or a plain error shape",
      "Format for logs consistently",
    ],
    install: "yarn add @cptn-fizzbin/errors",
    example: `try {
  await syncUsers()
} catch (thrown) {
  logger.error(stringifyError(toErrorLike(thrown)))
  throw new Error(\`User sync failed: \${getErrorMessage(thrown)}\`, {
    cause: toError(thrown),
  })
}`,
  },
  {
    id: "json",
    category: "Utilities",
    route: "utilities/json/",
    summary: "Recursive TypeScript types for JSON data, type guards to narrow them and two deep-traversal helpers. No runtime dependencies.",
    highlights: [
      "JsonValue, JsonObject and JsonArray types",
      "deepMap and deepForEach visit every node",
      "Each visit gets the key, dotted path and parent",
    ],
    install: "yarn add @cptn-fizzbin/json",
    example: `const redacted = deepMap(raw, (value, { key }) =>
  key === "password" ? "[REDACTED]" : value,
)

deepForEach(raw, (value, { fullKey }) => {
  if (value === null) console.warn(\`Null value at \${fullKey}\`)
})`,
  },
  {
    id: "vcr",
    category: "Utilities",
    route: "utilities/vcr/",
    summary: "Verify, Cache, Replay: records what your function calls return into cassette files and replays them, so tests run offline and deterministically.",
    highlights: [
      "Transport-agnostic: you choose which calls to wrap",
      "Sanitizers keep secrets out of cassettes",
      "No credentials needed in CI",
    ],
    install: "yarn add -D @cptn-fizzbin/vcr",
    example: `const { done } = await vcr.use("fetches-a-user.json")

const user = await vcr.wrapAsync("getUser", () => api.getUser(1), {
  sanitizer: (u) => ({ ...u, apiKey: "REDACTED" }),
})
await done()`,
  },
  {
    id: "dialog-ctrl",
    category: "Utilities",
    route: "api/dialog-ctrl/",
    summary: "Headless, promise-based dialog controllers for React. A dialog is declared in the component that uses it, and whoever opens it awaits the result.",
    highlights: [
      "Keeps the React context of where it is declared",
      "Works with any modal that takes open and onClose",
      "Handles remounting and browser back",
    ],
    install: "yarn add @cptn-fizzbin/dialog-ctrl",
    example: `const ctrl = useDialogCtrl<boolean>()

const handleClick = async () => {
  if (await ctrl.open()) deleteItem()
}`,
  },
  {
    id: "eslint-plugin",
    category: "Tooling",
    route: "tooling/eslint-plugin/",
    summary: "Shared ESLint flat-config presets and custom rules, each preset a plain array you spread into your config.",
    highlights: [
      "Recommended, TypeScript, imports, code style and React presets",
      "A custom no-as-unknown-as rule",
    ],
    install: "yarn add -D @cptn-fizzbin/eslint-plugin eslint",
    example: `import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
  ...fizzbin.codeStyle,
]`,
  },
  {
    id: "oxlint-plugin",
    category: "Tooling",
    route: "tooling/oxlint-plugin/",
    summary: "The Oxlint port of the ESLint plugin: shared configs and the same custom rule.",
    highlights: [
      "Extend the recommended config",
      "Includes no-as-unknown-as",
    ],
    install: "yarn add -D @cptn-fizzbin/oxlint-plugin oxlint oxlint-tsgolint",
    example: `import fizzbin from "@cptn-fizzbin/oxlint-plugin"
import { defineConfig } from "oxlint"

export default defineConfig({
  extends: [fizzbin.configs.recommended],
})`,
  },
  {
    id: "api-reports",
    category: "Tooling",
    route: "tooling/api-reports/",
    summary: "Shared API Extractor and TSDoc configuration. Packages extend it to write a committed report of their public API.",
    highlights: [
      "API changes show up in review",
      "CI fails when a report is out of date",
      "No runtime code",
    ],
    install: "yarn add -D @cptn-fizzbin/api-reports @microsoft/api-extractor",
    example: undefined,
  },
  {
    id: "codex-docs",
    category: "Tooling",
    route: "tooling/codex-docs/",
    summary: "The static site generator behind this site: Markdown or React pages, MUI in an art deco theme, and API reference pages.",
    highlights: [
      "Navigation from front matter, config or folders",
      "Component pages with createPage",
      "Live rebuild with codex serve",
    ],
    install: "yarn add -D @cptn-fizzbin/codex-docs",
    example: `codex build    # uses ./docs.config.yaml
codex serve    # serve and rebuild on change`,
  },
]

function Explorer({ base }: { base: string }) {
  const [category, setCategory] = useState("All")
  const [selected, setSelected] = useState(PACKAGES[0]!.id)
  const inCategory = (entry: Package, name: string) => name === "All" || entry.category === name

  // Links to a package, from search or the table of contents, select it.
  useEffect(() => {
    const select = () => {
      const id = window.location.hash.slice(1)
      if (!PACKAGES.some((entry) => entry.id === id)) return
      setCategory("All")
      setSelected(id)
    }
    select()
    window.addEventListener("hashchange", select)
    return () => window.removeEventListener("hashchange", select)
  }, [])

  const filter = (name: string | null) => {
    if (!name) return
    setCategory(name)
    const visible = PACKAGES.filter((entry) => inCategory(entry, name))
    if (!visible.some((entry) => entry.id === selected)) setSelected(visible[0]!.id)
  }

  return (
    <>
      <ToggleButtonGroup
        exclusive
        size="small"
        color="primary"
        value={category}
        onChange={(_, name: string | null) => filter(name)}
        aria-label="Filter packages"
        sx={{ flexWrap: "wrap", mb: 2 }}
      >
        {CATEGORIES.map((name) => <ToggleButton key={name} value={name}>{name}</ToggleButton>)}
      </ToggleButtonGroup>

      <Box role="group" aria-label="Packages" sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 3 }}>
        {PACKAGES.filter((entry) => inCategory(entry, category)).map((entry) => (
          <Chip
            key={entry.id}
            label={entry.id}
            color="primary"
            variant={entry.id === selected ? "filled" : "outlined"}
            aria-pressed={entry.id === selected}
            onClick={() => setSelected(entry.id)}
          />
        ))}
      </Box>

      {/* Every panel is rendered, so that search covers them all. */}
      {PACKAGES.map((entry) => (
        <Box
          key={entry.id}
          hidden={entry.id !== selected}
          sx={{ border: 1, borderTop: "5px double", borderColor: "primary.main", px: { xs: 2, sm: 3 }, pb: 2 }}
        >
          <Prose>
            <h3 id={entry.id}>{entry.id}</h3>
            <p>{entry.summary}</p>
            <ul>
              {entry.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
            </ul>
            {entry.example && <pre><code>{entry.example}</code></pre>}
            <pre><code>{entry.install}</code></pre>
          </Prose>
          <Button variant="outlined" href={`${base}${entry.route}`}>{`Read the ${entry.id} docs`}</Button>
        </Box>
      ))}
    </>
  )
}

export default createPage({
  config: { title: "Cptn Fizzbin JavaScript Toolkit", navLabel: "Home", sidebar: false },
  render: ({ base }) => (
    <>
      <Prose>
        <h1>Cptn Fizzbin JavaScript Toolkit</h1>
        <p>
          A Yarn workspaces monorepo of shared TypeScript packages, all published under the
          {" "}<code>@cptn-fizzbin</code> scope.
        </p>
        <h2 id="packages">Explore the packages</h2>
      </Prose>
      <Explorer base={base} />
      <Divider />
      <Prose>
        <h2 id="agent-skills">Agent skills</h2>
        <p>
          Each runtime and ESLint package has a matching agent skill under
          {" "}<code>{".agents/skills/cptn-fizzbin/<package>/SKILL.md"}</code> (Nexus DI packages share
          the <code>nexus-di</code> skill) so coding agents can use these packages correctly.
          {" "}<code>@cptn-fizzbin/api-reports</code> has no skill.
        </p>
      </Prose>
    </>
  ),
})
