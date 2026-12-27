import MuiBreadcrumbs from "@mui/material/Breadcrumbs"
import Link from "@mui/material/Link"
import Typography from "@mui/material/Typography"

import type { Breadcrumb } from "#/types.ts"

/** The page's place in the navigation. The last step is the page itself. */
export function Breadcrumbs({ trail }: { trail: Breadcrumb[] }) {
  return (
    <MuiBreadcrumbs aria-label="Breadcrumbs" sx={{ mb: 2, fontSize: "0.9rem" }}>
      {trail.map((step, index) => {
        const current = index === trail.length - 1

        return step.url !== undefined && !current
          ? <Link key={index} href={step.url} underline="hover">{step.label}</Link>
          : (
              <Typography key={index} aria-current={current ? "page" : undefined} color="text.secondary" sx={{ fontSize: "inherit" }}>
                {step.label}
              </Typography>
            )
      })}
    </MuiBreadcrumbs>
  )
}
