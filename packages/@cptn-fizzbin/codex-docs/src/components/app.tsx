import DarkMode from "@mui/icons-material/DarkMode"
import LightMode from "@mui/icons-material/LightMode"
import MenuIcon from "@mui/icons-material/Menu"
import AppBar from "@mui/material/AppBar"
import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import CssBaseline from "@mui/material/CssBaseline"
import Drawer from "@mui/material/Drawer"
import IconButton from "@mui/material/IconButton"
import Link from "@mui/material/Link"
import Toolbar from "@mui/material/Toolbar"
import Typography from "@mui/material/Typography"
import { ThemeProvider, useColorScheme } from "@mui/material/styles"
import { useMemo, useState } from "react"

import { Divider, Sunburst } from "#/theme/ornaments.tsx"
import { createDecoTheme, DISPLAY_FONT, HEADING_FONT } from "#/theme/theme.ts"
import type { ClientData, PageData, PageLink } from "#/types.ts"

import { Article } from "./article.tsx"
import { Search } from "./search.tsx"
import { Sidebar } from "./sidebar.tsx"

const SIDEBAR_WIDTH = 290

interface AppProps {
  data: ClientData
  /** The article's HTML. Only the server passes it. */
  article?: string
}

/** The mode is unknown while server rendering, so both icons are emitted and CSS picks one. */
function ModeToggle() {
  const { mode, systemMode, setMode } = useColorScheme()
  const current = mode === "system" ? systemMode : mode

  return (
    <IconButton color="primary" aria-label="Toggle dark mode" onClick={() => setMode(current === "dark" ? "light" : "dark")}>
      <Box component="span" sx={(theme) => ({ display: "flex", ...theme.applyStyles("dark", { display: "none" }) })}>
        <DarkMode />
      </Box>
      <Box component="span" sx={(theme) => ({ display: "none", ...theme.applyStyles("dark", { display: "flex" }) })}>
        <LightMode />
      </Box>
    </IconButton>
  )
}

function Hero({ hero, title }: { hero: NonNullable<PageData["hero"]>; title: string }) {
  return (
    <Box component="header" sx={{ textAlign: "center", mb: 4 }}>
      <Sunburst />
      <Typography component="p" sx={{ fontFamily: DISPLAY_FONT, fontSize: { xs: "2.2rem", md: "3.6rem" }, color: "primary.main", mt: 2 }}>
        {hero.title ?? title}
      </Typography>
      <Typography sx={{ fontSize: "1.2rem", letterSpacing: "0.2em", textTransform: "uppercase" }}>
        {hero.tagline}
      </Typography>
      <Box sx={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 2, mt: 3 }}>
        {hero.actions.map((action, index) => (
          <Button key={action.href} href={action.href} size="large" variant={index === 0 ? "contained" : "outlined"}>
            {action.label}
          </Button>
        ))}
      </Box>
      <Divider />
    </Box>
  )
}

function Pager({ previous, next }: { previous?: PageLink; next?: PageLink }) {
  return (
    <Box component="nav" aria-label="Pages" sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
      {previous ? <Button href={previous.url} variant="outlined">← {previous.label}</Button> : <span />}
      {next ? <Button href={next.url} variant="outlined">{next.label} →</Button> : <span />}
    </Box>
  )
}

function Layout({ data, article }: AppProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { site, nav, route } = data
  const toc = data.headings.filter((heading) => heading.level === 2 || heading.level === 3)
  const sidebar = <Sidebar nav={nav} base={site.base} route={route} />

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{ bgcolor: "background.default", color: "text.primary", backgroundImage: "none", borderBottom: "5px double", borderColor: "primary.main" }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <IconButton color="primary" aria-label="Open navigation" onClick={() => setMenuOpen(true)} sx={{ display: { md: "none" } }}>
            <MenuIcon />
          </IconButton>
          <Link href={site.base} underline="none" noWrap sx={{ fontFamily: DISPLAY_FONT, fontSize: { xs: "1.1rem", sm: "1.5rem" }, mr: "auto" }}>
            {site.title}
          </Link>
          {site.header.links.map((link) => (
            <Button key={link.href} href={link.href} sx={{ display: { xs: "none", sm: "inline-flex" } }}>{link.label}</Button>
          ))}
          <Search base={site.base} />
          <ModeToggle />
        </Toolbar>
      </AppBar>

      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} sx={{ display: { md: "none" } }}>
        <Box sx={{ width: SIDEBAR_WIDTH }}>{sidebar}</Box>
      </Drawer>

      <Box sx={{ display: "flex", flex: 1, width: "100%", maxWidth: 1500, mx: "auto" }}>
        <Box sx={{ display: { xs: "none", md: "block" }, width: SIDEBAR_WIDTH, flexShrink: 0, borderRight: 1, borderColor: "divider" }}>
          <Box sx={{ position: "sticky", top: 70, maxHeight: "calc(100vh - 70px)", overflowY: "auto" }}>{sidebar}</Box>
        </Box>

        <Box component="main" sx={{ flex: 1, minWidth: 0, px: { xs: 2, sm: 5 }, py: 4 }}>
          <Box sx={{ maxWidth: 860, mx: "auto" }}>
            {data.hero && <Hero hero={data.hero} title={site.title} />}
            <Article html={article} />
            <Divider />
            <Pager previous={data.previous} next={data.next} />
          </Box>
        </Box>

        {toc.length > 0 && (
          <Box component="aside" aria-label="On this page" sx={{ display: { xs: "none", lg: "block" }, width: 240, flexShrink: 0 }}>
            <Box sx={{ position: "sticky", top: 70, maxHeight: "calc(100vh - 70px)", overflowY: "auto", py: 4, pr: 2 }}>
              <Typography sx={{ fontFamily: HEADING_FONT, color: "primary.main", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700, mb: 1 }}>
                On this page
              </Typography>
              {toc.map((heading) => (
                <Link
                  key={heading.id}
                  href={`#${heading.id}`}
                  underline="hover"
                  sx={{ display: "block", color: "text.secondary", fontSize: "0.88rem", py: 0.25, pl: heading.level === 3 ? 1.5 : 0, overflowWrap: "anywhere" }}
                >
                  {heading.text}
                </Link>
              ))}
            </Box>
          </Box>
        )}
      </Box>

      {site.footer && (
        <Box component="footer" sx={{ borderTop: "5px double", borderColor: "primary.main", p: 3, textAlign: "center" }}>
          <Typography variant="body2" sx={{ letterSpacing: "0.14em" }}>{site.footer.text}</Typography>
        </Box>
      )}
    </Box>
  )
}

export function App({ data, article }: AppProps) {
  const theme = useMemo(() => createDecoTheme(data.site.theme), [data.site.theme])

  return (
    <ThemeProvider theme={theme} defaultMode={data.site.theme.defaultMode}>
      <CssBaseline enableColorScheme />
      <Layout data={data} article={article} />
    </ThemeProvider>
  )
}
