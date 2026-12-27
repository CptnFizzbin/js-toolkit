import Button from "@mui/material/Button"
import List from "@mui/material/List"
import ListItemButton from "@mui/material/ListItemButton"
import ListSubheader from "@mui/material/ListSubheader"
import Menu from "@mui/material/Menu"
import MenuItem from "@mui/material/MenuItem"
import { RiArrowDownSLine, RiGithubFill } from "@remixicon/react"
import { useId, useState } from "react"

import type { DocsLink, DocsLinkGroup } from "#/config.ts"

type HeaderLink = DocsLink | DocsLinkGroup

const icon = (href: string) => href.startsWith("https://github.com/") ? <RiGithubFill size={18} /> : undefined

const display = { xs: "none", sm: "inline-flex" }

function Dropdown({ label, items }: DocsLinkGroup) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const id = useId()
  const open = anchor !== null

  return (
    <>
      <Button
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        endIcon={<RiArrowDownSLine size={18} />}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ display }}
      >
        {label}
      </Button>
      <Menu id={id} anchorEl={anchor} open={open} onClose={() => setAnchor(null)}>
        {items.map((link, index) => (
          <MenuItem key={index} component="a" href={link.href} onClick={() => setAnchor(null)} sx={{ gap: 1 }}>
            {icon(link.href)}
            {link.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}

/** The header's links, with a dropdown for each group. Hidden on the narrowest screens. */
export function HeaderLinks({ links }: { links: HeaderLink[] }) {
  return (
    <>
      {links.map((link, index) => "items" in link
        ? <Dropdown key={index} {...link} />
        : (
            <Button key={index} href={link.href} startIcon={icon(link.href)} sx={{ display }}>
              {link.label}
            </Button>
          ))}
    </>
  )
}

const item = (link: DocsLink, key: number, indent = 2) => (
  <ListItemButton key={key} component="a" href={link.href} sx={{ gap: 1, pl: indent }}>
    {icon(link.href)}
    {link.label}
  </ListItemButton>
)

/** The same links as a list, for the drawer. */
export function HeaderMenu({ links }: { links: HeaderLink[] }) {
  return (
    <List component="nav" aria-label="Links" sx={{ borderBottom: 1, borderColor: "divider" }}>
      {links.map((link, index) => "items" in link
        ? (
            <List key={index} disablePadding subheader={<ListSubheader disableSticky>{link.label}</ListSubheader>}>
              {link.items.map((child, at) => item(child, at, 4))}
            </List>
          )
        : item(link, index))}
    </List>
  )
}
