import AppBar from "@mui/material/AppBar"
import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import CssBaseline from "@mui/material/CssBaseline"
import Drawer from "@mui/material/Drawer"
import IconButton from "@mui/material/IconButton"
import Link from "@mui/material/Link"
import { ThemeProvider } from "@mui/material/styles"
import Toolbar from "@mui/material/Toolbar"
import Typography from "@mui/material/Typography"
import { RiEditLine, RiMenuLine } from "@remixicon/react"
import type { ComponentType } from "react"
import { useMemo, useState } from "react"

import { UrlContext } from "#/mdxPage.tsx"
import { Divider } from "#/theme/ornaments.tsx"
import { createDecoTheme, DISPLAY_FONT, HEADING_FONT } from "#/theme/theme.ts"
import type { ClientData, PageProps } from "#/types.ts"

import { Article } from "./article.tsx"
import { Banner } from "./banner.tsx"
import { HeaderLinks, HeaderMenu } from "./headerLinks.tsx"
import { Hero } from "./hero.tsx"
import { ModeToggle } from "./modeToggle.tsx"
import { Pager } from "./pager.tsx"
import { Search } from "./search.tsx"
import { Sidebar } from "./sidebar.tsx"

const SIDEBAR_WIDTH = 290

interface AppProps {
  data: ClientData
  /** The article's HTML. Only the server passes it. */
  article?: string
  /** The component of a component page. */
  Page?: ComponentType<PageProps>
}

function Layout({ data, article, Page }: AppProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { site, nav, route } = data
  const toc = data.headings.filter((heading) => heading.level === 2 || heading.level === 3)
  const showSidebar = data.sidebar !== false
  const sidebar = <Sidebar nav={nav} base={site.base} route={route} />
  const links = site.header.links
  // The drawer holds the sidebar on small screens, and the header links on the smallest.
  const menuBelow = showSidebar ? "md" : links.length > 0 ? "sm" : undefined

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {site.banner && <Banner base={site.base} {...site.banner} />}
      <AppBar
        position="sticky"
        elevation={0}
        sx={{ bgcolor: "background.default", color: "text.primary", backgroundImage: "none", borderBottom: "5px double", borderColor: "primary.main" }}
      >
        <Toolbar sx={{ gap: 1 }}>
          {menuBelow && (
            <IconButton color="primary" aria-label="Open navigation" onClick={() => setMenuOpen(true)} sx={{ display: { [menuBelow]: "none" } }}>
              <RiMenuLine />
            </IconButton>
          )}
          <Link href={site.base} underline="none" noWrap sx={{ fontFamily: DISPLAY_FONT, fontSize: { xs: "1.1rem", sm: "1.5rem" }, mr: "auto" }}>
            {site.title}
          </Link>
          <HeaderLinks links={links} />
          <Search base={site.base} />
          <ModeToggle />
        </Toolbar>
      </AppBar>

      {menuBelow && (
        <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} sx={{ display: { [menuBelow]: "none" } }}>
          <Box sx={{ width: SIDEBAR_WIDTH }}>
            {links.length > 0 && (
              <Box sx={{ display: { sm: "none" } }}>
                <HeaderMenu links={links} />
              </Box>
            )}
            {showSidebar && sidebar}
          </Box>
        </Drawer>
      )}

      <Box sx={{ display: "flex", flex: 1, width: "100%", maxWidth: 1500, mx: "auto" }}>
        {showSidebar && (
          <Box sx={{ display: { xs: "none", md: "block" }, width: SIDEBAR_WIDTH, flexShrink: 0, borderRight: 1, borderColor: "divider" }}>
            <Box sx={{ position: "sticky", top: 70, maxHeight: "calc(100vh - 70px)", overflowY: "auto" }}>{sidebar}</Box>
          </Box>
        )}

        <Box component="main" sx={{ flex: 1, minWidth: 0, px: { xs: 2, sm: 5 }, py: 4 }}>
          <Box sx={{ maxWidth: 860, mx: "auto" }}>
            {data.hero && <Hero {...data.hero} title={data.hero.title ?? site.title} />}
            {Page
              ? (
                  <UrlContext value={(url) => data.urls?.[url] ?? url}>
                    <Box component="article"><Page title={data.title} route={route} base={site.base} /></Box>
                  </UrlContext>
                )
              : <Article html={article} />}
            {data.editUrl && (
              <Button href={data.editUrl} startIcon={<RiEditLine size={18} />} sx={{ mt: 4 }}>Edit this page</Button>
            )}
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
          <Typography variant="body2" sx={{ letterSpacing: "0.14em" }}>{[site.footer.license, site.footer.copyright].filter(Boolean).join(" · ")}</Typography>
        </Box>
      )}
    </Box>
  )
}

export function App({ data, article, Page }: AppProps) {
  const theme = useMemo(() => createDecoTheme(data.site.theme), [data.site.theme])

  return (
    <ThemeProvider theme={theme} defaultMode={data.site.theme.defaultMode}>
      <CssBaseline enableColorScheme />
      <Layout data={data} article={article} Page={Page} />
    </ThemeProvider>
  )
}
