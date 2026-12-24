import Box from "@mui/material/Box"
import Button from "@mui/material/Button"

import type { PageLink } from "#/types.ts"

/** Links to the previous and next pages. */
export function Pager({ previous, next }: { previous?: PageLink; next?: PageLink }) {
  return (
    <Box component="nav" aria-label="Pages" sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
      {previous ? <Button href={previous.url} variant="outlined">← {previous.label}</Button> : <span />}
      {next ? <Button href={next.url} variant="outlined">{next.label} →</Button> : <span />}
    </Box>
  )
}
