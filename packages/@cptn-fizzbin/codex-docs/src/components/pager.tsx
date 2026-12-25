import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import { RiArrowLeftLine, RiArrowRightLine } from "@remixicon/react"

import type { PageLink } from "#/types.ts"

/** Links to the previous and next pages. */
export function Pager({ previous, next }: { previous?: PageLink; next?: PageLink }) {
  return (
    <Box component="nav" aria-label="Pages" sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
      {previous ? <Button href={previous.url} variant="outlined" startIcon={<RiArrowLeftLine size={18} />}>{previous.label}</Button> : <span />}
      {next ? <Button href={next.url} variant="outlined" endIcon={<RiArrowRightLine size={18} />}>{next.label}</Button> : <span />}
    </Box>
  )
}
