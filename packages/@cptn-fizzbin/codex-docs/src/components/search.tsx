import SearchIcon from "@mui/icons-material/Search"
import Box from "@mui/material/Box"
import Dialog from "@mui/material/Dialog"
import IconButton from "@mui/material/IconButton"
import List from "@mui/material/List"
import ListItemButton from "@mui/material/ListItemButton"
import ListItemText from "@mui/material/ListItemText"
import TextField from "@mui/material/TextField"
import Typography from "@mui/material/Typography"
import { useEffect, useState } from "react"

import type { SearchEntry } from "#/types.ts"

export function search(entries: SearchEntry[], query: string): SearchEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []

  return entries
    .map((entry) => {
      const title = entry.title.toLowerCase()
      const headings = entry.headings.join(" ").toLowerCase()
      const text = entry.text.toLowerCase()
      let score = 0
      for (const word of words) {
        const points = (title.includes(word) ? 10 : 0) + (headings.includes(word) ? 4 : 0)
          + (text.includes(word) ? 1 : 0)
        if (points === 0) return { entry, score: 0 }
        score += points
      }
      return { entry, score }
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((result) => result.entry)
}

export function Search({ base }: { base: string }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [entries, setEntries] = useState<SearchEntry[]>()

  useEffect(() => {
    if (!open || entries) return
    void fetch(`${base}search.json`)
      .then((response) => response.json() as Promise<SearchEntry[]>)
      .then(setEntries)
  }, [open, entries, base])

  const results = search(entries ?? [], query)

  return (
    <>
      <IconButton color="primary" aria-label="Search" onClick={() => setOpen(true)}>
        <SearchIcon />
      </IconButton>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm" aria-label="Search">
        <Box sx={{ p: 2, border: 3, borderStyle: "double", borderColor: "primary.main" }}>
          <TextField
            autoFocus
            fullWidth
            label="Search the documentation"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <List>
            {results.map((entry) => (
              <ListItemButton key={entry.url} component="a" href={entry.url}>
                <ListItemText primary={entry.title} secondary={`${entry.text.slice(0, 100)}…`} />
              </ListItemButton>
            ))}
          </List>
          {query && entries && results.length === 0 && <Typography sx={{ p: 2 }}>No pages match.</Typography>}
        </Box>
      </Dialog>
    </>
  )
}
