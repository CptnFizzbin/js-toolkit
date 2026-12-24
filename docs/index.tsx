import Box from "@mui/material/Box"
import Card from "@mui/material/Card"
import CardActionArea from "@mui/material/CardActionArea"
import CardContent from "@mui/material/CardContent"
import Typography from "@mui/material/Typography"

import { createPage, Divider, HEADING_FONT, Prose } from "@cptn-fizzbin/codex-docs/ui"

interface Group {
  id: string
  title: string
  packages: {
    name: string
    /** Its main documentation page, relative to the site's base. */
    route: string
    summary: string
  }[]
}

const GROUPS: Group[] = [
  {
    id: "frameworks",
    title: "Application frameworks",
    packages: [
      { name: "nexus-di", route: "frameworks/nexus-di/", summary: "Type-safe dependency injection for Node." },
      { name: "nexus-di-express", route: "frameworks/nexus-di-express/", summary: "A Nexus DI context for every Express request." },
      { name: "configly", route: "frameworks/configly/", summary: "YAML configuration, merged and validated." },
      { name: "tasker", route: "frameworks/tasker/", summary: "Recurring background tasks that run on one instance at a time." },
    ],
  },
  {
    id: "utilities",
    title: "Utilities",
    packages: [
      { name: "errors", route: "utilities/errors/", summary: "Safe handling of anything that gets thrown." },
      { name: "json", route: "utilities/json/", summary: "JSON types, type guards and deep traversal." },
      { name: "vcr", route: "utilities/vcr/", summary: "Record and replay calls so tests run offline." },
      { name: "dialog-ctrl", route: "api/dialog-ctrl/", summary: "Promise-based dialog controllers for React." },
    ],
  },
  {
    id: "tooling",
    title: "Build and release tooling",
    packages: [
      { name: "eslint-plugin", route: "tooling/eslint-plugin/", summary: "Shared ESLint presets and custom rules." },
      { name: "oxlint-plugin", route: "tooling/oxlint-plugin/", summary: "The same presets and rules for Oxlint." },
      { name: "api-reports", route: "tooling/api-reports/", summary: "API Extractor and TSDoc base configuration." },
      { name: "codex-docs", route: "tooling/codex-docs/", summary: "The static site generator behind this site." },
    ],
  },
]

function Tiles({ group, base }: { group: Group; base: string }) {
  return (
    <>
      <Prose>
        <h2 id={group.id}>{group.title}</h2>
      </Prose>
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
        }}
      >
        {group.packages.map((entry) => (
          <Card key={entry.name} variant="outlined" sx={{ borderTop: "5px double", borderColor: "primary.main" }}>
            <CardActionArea href={`${base}${entry.route}`} sx={{ height: "100%", display: "flex", alignItems: "flex-start", flexDirection: "column", justifyContent: "flex-start" }}>
              <CardContent sx={{ overflowWrap: "anywhere" }}>
                <Typography component="div" color="primary" gutterBottom sx={{ fontFamily: HEADING_FONT, fontSize: "1.2rem", fontWeight: 700, lineHeight: 1.25 }}>
                  {entry.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">{entry.summary}</Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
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
      </Prose>
      {GROUPS.map((group) => <Tiles key={group.id} group={group} base={base} />)}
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
