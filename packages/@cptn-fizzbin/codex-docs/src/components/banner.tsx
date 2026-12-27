import Box from "@mui/material/Box"
import IconButton from "@mui/material/IconButton"
import Typography from "@mui/material/Typography"
import { RiCloseLine } from "@remixicon/react"
import { useState, useSyncExternalStore } from "react"

/** Set on the root element before the first paint, so a dismissed banner does not flash. */
const DISMISSED = "data-codex-banner-dismissed"

/** Sites on one origin, such as GitHub Pages projects, share storage, so the base is included. */
const storageKey = (base: string, id: string): string => `codex-banner:${base}:${id}`

export function bannerScript(base: string, id: string): string {
  const key = JSON.stringify(storageKey(base, id)).replace(/</g, "\\u003c")
  return `<script>try{if(localStorage.getItem(${key}))document.documentElement.setAttribute("${DISMISSED}","")}catch{}</script>`
}

const subscribe = (): (() => void) => () => {}

/** Storage can be blocked, and the banner is then shown on every visit. */
const wasDismissed = (key: string): boolean => {
  try {
    return localStorage.getItem(key) !== null
  } catch {
    return false
  }
}

/** An announcement that stays dismissed, for its `id`, once closed. */
export function Banner({ base, id, text }: { base: string; id: string; text: string }) {
  const key = storageKey(base, id)
  const [closed, setClosed] = useState<string>()
  // The server renders the banner, so hydration does too before storage is read.
  const stored = useSyncExternalStore(subscribe, () => wasDismissed(key), () => false)

  if (stored || closed === key) return null

  const dismiss = (): void => {
    setClosed(key)
    try {
      localStorage.setItem(key, "1")
    } catch {
      // Blocked storage only means it comes back on the next visit.
    }
  }

  return (
    <Box
      component="aside"
      aria-label="Announcement"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        px: 2,
        py: 0.5,
        bgcolor: "primary.main",
        color: "primary.contrastText",
        [`[${DISMISSED}] &`]: { display: "none" },
      }}
    >
      <Typography sx={{ flex: 1, textAlign: "center" }}>{text}</Typography>
      <IconButton size="small" color="inherit" aria-label="Dismiss announcement" onClick={dismiss}>
        <RiCloseLine size={18} />
      </IconButton>
    </Box>
  )
}
