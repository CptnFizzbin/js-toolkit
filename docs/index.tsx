import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Card from "@mui/material/Card"
import CardActions from "@mui/material/CardActions"
import CardContent from "@mui/material/CardContent"
import IconButton from "@mui/material/IconButton"
import Link from "@mui/material/Link"
import Tooltip from "@mui/material/Tooltip"
import Typography from "@mui/material/Typography"
import { RiCodeSSlashLine } from "@remixicon/react"

import { createPage, Divider, HEADING_FONT, Prose } from "@cptn-fizzbin/codex-docs/ui"

interface Group {
  id: string
  title: string
  packages: {
    name: string
    /** Its guide, relative to the site's base. */
    guide?: string
    /** Its API reference, relative to the site's base. */
    api?: string
    summary: string
  }[]
}

const GROUPS: Group[] = [
  {
    id: "frameworks",
    title: "Application frameworks",
    packages: [
      {
        name: "nexus-di",
        guide: "frameworks/nexus-di/",
        api: "api/nexus-di/",
        summary: "Type-safe dependency injection for Node.",
      },
      {
        name: "nexus-di-express",
        guide: "frameworks/nexus-di-express/",
        api: "api/nexus-di-express/",
        summary: "A Nexus DI context for every Express request.",
      },
      {
        name: "configly",
        guide: "frameworks/configly/",
        api: "api/configly/",
        summary: "YAML configuration, merged and validated.",
      },
      {
        name: "tasker",
        guide: "frameworks/tasker/",
        api: "api/tasker/",
        summary: "Recurring background tasks that run on one instance at a time.",
      },
    ],
  },
  {
    id: "utilities",
    title: "Utilities",
    packages: [
      {
        name: "errors",
        guide: "utilities/errors/",
        api: "api/errors/",
        summary: "Safe handling of anything that gets thrown.",
      },
      {
        name: "json",
        guide: "utilities/json/",
        api: "api/json/",
        summary: "JSON types, type guards and deep traversal.",
      },
      { name: "vcr", guide: "utilities/vcr/", api: "api/vcr/", summary: "Record and replay calls so tests run offline." },
      {
        name: "dialog-ctrl",
        guide: "utilities/dialog-ctrl/",
        api: "api/dialog-ctrl/",
        summary: "Promise-based dialog controllers for React.",
      },
    ],
  },
  {
    id: "tooling",
    title: "Build and release tooling",
    packages: [
      {
        name: "eslint-plugin",
        guide: "tooling/eslint-plugin/",
        api: "api/eslint-plugin/",
        summary: "Shared ESLint presets and custom rules.",
      },
      {
        name: "oxlint-plugin",
        guide: "tooling/oxlint-plugin/",
        api: "api/oxlint-plugin/",
        summary: "The same presets and rules for Oxlint.",
      },
      {
        name: "codex-docs",
        guide: "tooling/codex-docs/",
        api: "api/codex-docs/",
        summary: "The static site generator behind this site.",
      },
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
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            sm: "repeat(3, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
        }}
      >
        {group.packages.map((entry) => (
          <Card
            key={entry.name}
            variant="outlined"
            sx={{
              "position": "relative",
              "display": "flex",
              "flexDirection": "column",
              "borderTop": "5px double",
              "borderColor": "primary.main",
              "&:hover": { bgcolor: "action.hover" },
            }}
          >
            <CardContent sx={{ flex: 1, overflowWrap: "anywhere" }}>
              <Typography
                component="div"
                gutterBottom
                sx={{ fontFamily: HEADING_FONT, fontSize: "1.2rem", fontWeight: 700, lineHeight: 1.25 }}
              >
                {/* Stretched over the tile, so that all of it opens the main page. */}
                <Link
                  href={`${base}${entry.guide ?? entry.api}`}
                  underline="none"
                  sx={{ "&::after": { content: "\"\"", position: "absolute", inset: 0 } }}
                >
                  {entry.name}
                </Link>
              </Typography>
              <Typography variant="body2" color="text.secondary">{entry.summary}</Typography>
            </CardContent>
            <CardActions disableSpacing sx={{ justifyContent: "space-between", px: 1, pb: 1 }}>
              <Button
                href={`${base}${entry.guide ?? entry.api}`}
                aria-label={`Read more about ${entry.name}`}
                sx={{ position: "relative" }}
              >Read more
              </Button>
              {entry.api && (
                <Tooltip title="API reference">
                  <IconButton
                    color="primary"
                    href={`${base}${entry.api}`}
                    aria-label={`${entry.name} API reference`}
                    sx={{ position: "relative" }}
                  >
                    <RiCodeSSlashLine size={20} />
                  </IconButton>
                </Tooltip>
              )}
            </CardActions>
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
      {GROUPS.map((group) => <Tiles key={group.id} group={group} base={base} />)}
      <Divider />
      <Prose>
        <h2 id="agent-skills">Agent skills</h2>
        <p>
          Each runtime and ESLint package has a matching agent skill under
          {" "}<code>{".agents/skills/cptn-fizzbin/<package>/SKILL.md"}</code> (Nexus DI packages share
          the <code>nexus-di</code> skill) so coding agents can use these packages correctly.
        </p>
      </Prose>
    </>
  ),
})
