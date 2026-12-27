import Box from "@mui/material/Box"
import type { ReactNode } from "react"
import { useRef } from "react"

import { COLOR_ATTRIBUTE, HEADING_FONT } from "#/theme/theme.ts"

import { useMermaid } from "./mermaid.ts"

const styles = {
  "overflowWrap": "break-word",
  "fontSize": "1.05rem",
  "lineHeight": 1.75,
  "& h1, & h2, & h3, & h4": { fontFamily: HEADING_FONT, lineHeight: 1.25, scrollMarginTop: "5rem" },
  "& h1": {
    fontSize: { xs: "2rem", md: "2.6rem" },
    color: "primary.main",
    letterSpacing: "0.04em",
    borderBottom: "5px double",
    borderColor: "primary.main",
    pb: 1.5,
    mt: 0,
  },
  "& h2": { fontSize: "1.8rem", color: "primary.main", borderBottom: 1, borderColor: "divider", pb: 0.5, mt: 5 },
  "& h2::before": { content: "\"◆\"", fontSize: "0.55em", verticalAlign: "middle", mr: 1.5 },
  "& h3": { fontSize: "1.4rem", mt: 4 },
  "& h4": { fontSize: "1.15rem", color: "secondary.main", mt: 3 },
  // Buttons that are links keep their own colours.
  "& a:not(.MuiButtonBase-root)": { color: "primary.main", textUnderlineOffset: "3px" },
  "& code": { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: "0.86em" },
  "& h1 code, & h2 code, & h3 code, & h4 code": { font: "inherit", border: 0, bgcolor: "transparent", p: 0 },
  "& :not(pre, h1, h2, h3, h4) > code": { border: 1, borderColor: "divider", bgcolor: "background.paper", px: 0.5 },
  "& pre": {
    p: 2,
    overflowX: "auto",
    lineHeight: 1.55,
    bgcolor: "background.paper",
    border: 1,
    borderLeftWidth: 5,
    borderColor: "primary.main",
  },
  "& pre.mermaid[data-rendered]": { textAlign: "center", bgcolor: "transparent", border: 0, p: 0 },
  "& .shiki span": { color: "var(--shiki-light)" },
  [`[${COLOR_ATTRIBUTE}="dark"] & .shiki span`]: { color: "var(--shiki-dark)" },
  "& table": { display: "block", overflowX: "auto", borderCollapse: "collapse", my: 3 },
  "& th, & td": { border: 1, borderColor: "divider", px: 1.5, py: 0.75, textAlign: "left", verticalAlign: "top" },
  "& th": { fontFamily: HEADING_FONT, color: "primary.main", bgcolor: "background.paper", letterSpacing: "0.08em" },
  "& blockquote": { m: 0, my: 2, pl: 2, borderLeft: "4px double", borderColor: "secondary.main" },
  "& .admonition": {
    my: 3,
    px: 2,
    py: 1.5,
    border: 1,
    borderLeftWidth: 5,
    borderColor: "var(--admonition)",
    bgcolor: "background.paper",
  },
  "& .admonition > :last-child": { mb: 0 },
  "& .admonition-title": { m: 0, fontFamily: HEADING_FONT, fontWeight: 700, letterSpacing: "0.08em", color: "var(--admonition)" },
  "& .admonition-note": { "--admonition": "var(--mui-palette-text-secondary)" },
  "& .admonition-tip": { "--admonition": "var(--mui-palette-success-main)" },
  "& .admonition-info": { "--admonition": "var(--mui-palette-info-main)" },
  "& .admonition-warning": { "--admonition": "var(--mui-palette-warning-main)" },
  "& .admonition-danger": { "--admonition": "var(--mui-palette-error-main)" },
  "& img": { maxWidth: "100%" },
  "& hr": { border: 0, borderTop: "3px double", borderColor: "primary.main" },
} as const

/**
 * `html` is only given on the server. In the browser React keeps the rendered
 * markup while hydrating and, as the empty value never changes, leaves it alone.
 */
export function Article({ html = "" }: { html?: string }) {
  const ref = useRef<HTMLElement>(null)
  useMermaid(ref)

  return <Box ref={ref} component="article" sx={styles} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
}

/**
 * The typography of markdown pages, for component pages that want it.
 */
export function Prose({ children }: { children?: ReactNode }) {
  return <Box sx={styles}>{children}</Box>
}
