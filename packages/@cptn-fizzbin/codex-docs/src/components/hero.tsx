import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Typography from "@mui/material/Typography"
import type { ReactNode } from "react"

import { Divider, Sunburst } from "#/theme/ornaments.tsx"
import { DISPLAY_FONT } from "#/theme/theme.ts"

interface HeroProps {
  title: string
  tagline: string
  actions?: { label: string; href: string }[]
  children?: ReactNode
}

/** A sunburst banner with a title, a tagline and optional buttons. */
export function Hero({ title, tagline, actions = [], children }: HeroProps) {
  return (
    <Box component="header" sx={{ textAlign: "center", mb: 4 }}>
      <Sunburst />
      <Typography component="p" sx={{ fontFamily: DISPLAY_FONT, fontSize: { xs: "2.2rem", md: "3.6rem" }, color: "primary.main", mt: 2 }}>
        {title}
      </Typography>
      <Typography sx={{ fontSize: "1.2rem", letterSpacing: "0.2em", textTransform: "uppercase" }}>
        {tagline}
      </Typography>
      {actions.length > 0 && (
        <Box sx={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 2, mt: 3 }}>
          {actions.map((action, index) => (
            <Button key={action.href} href={action.href} size="large" variant={index === 0 ? "contained" : "outlined"}>
              {action.label}
            </Button>
          ))}
        </Box>
      )}
      {children}
      <Divider />
    </Box>
  )
}
