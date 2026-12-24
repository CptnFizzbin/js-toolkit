import ExpandLess from "@mui/icons-material/ExpandLess"
import ExpandMore from "@mui/icons-material/ExpandMore"
import Box from "@mui/material/Box"
import Collapse from "@mui/material/Collapse"
import IconButton from "@mui/material/IconButton"
import Link from "@mui/material/Link"
import List from "@mui/material/List"
import ListItem from "@mui/material/ListItem"
import type { SxProps, Theme } from "@mui/material/styles"
import { useState } from "react"

import type { NavNode } from "#/navigation.ts"
import { HEADING_FONT } from "#/theme/theme.ts"
import { routeUrl } from "#/types.ts"

const contains = (node: NavNode, route: string): boolean =>
  node.path === route || node.children.some((child) => contains(child, route))

function Item({ node, depth, base, route }: { node: NavNode; depth: number; base: string; route: string }) {
  const [open, setOpen] = useState(depth === 0 || contains(node, route))
  const active = node.hasPage && node.path === route
  const heading = depth === 0 && node.children.length > 0
  const href = node.href ?? (node.hasPage && node.path !== undefined ? routeUrl(base, node.path) : undefined)

  const sx: SxProps<Theme> = {
    display: "block",
    flex: 1,
    py: 0.6,
    pl: 1.5,
    borderLeft: 3,
    borderColor: active ? "primary.main" : "transparent",
    color: active || heading ? "primary.main" : "text.primary",
    fontFamily: heading ? HEADING_FONT : undefined,
    fontSize: heading ? "1.1rem" : "0.95rem",
    fontWeight: active || heading ? 700 : 400,
    letterSpacing: heading ? "0.12em" : undefined,
    textTransform: heading ? "uppercase" : undefined,
    overflowWrap: "anywhere",
  }

  return (
    <>
      <ListItem disablePadding sx={{ mt: heading ? 2 : 0 }}>
        {href
          ? (
              <Link href={href} underline="hover" aria-current={active ? "page" : undefined} sx={sx}>
                {node.label}
              </Link>
            )
          : <Box component="span" sx={sx}>{node.label}</Box>}
        {node.children.length > 0 && (
          <IconButton
            size="small"
            color="primary"
            aria-label={`${open ? "Collapse" : "Expand"} ${node.label}`}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
          </IconButton>
        )}
      </ListItem>
      {node.children.length > 0 && (
        <Collapse in={open}>
          <List disablePadding sx={{ pl: depth === 0 ? 0 : 2 }}>
            {node.children.map((child) => (
              <Item key={child.path ?? child.href} node={child} depth={depth + 1} base={base} route={route} />
            ))}
          </List>
        </Collapse>
      )}
    </>
  )
}

export function Sidebar({ nav, base, route }: { nav: NavNode[]; base: string; route: string }) {
  return (
    <List component="nav" aria-label="Documentation" sx={{ px: 2, py: 2 }}>
      {nav.map((node) => <Item key={node.path ?? node.href} node={node} depth={0} base={base} route={route} />)}
    </List>
  )
}
