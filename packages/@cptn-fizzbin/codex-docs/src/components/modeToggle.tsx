import DarkMode from "@mui/icons-material/DarkMode"
import LightMode from "@mui/icons-material/LightMode"
import Box from "@mui/material/Box"
import IconButton from "@mui/material/IconButton"
import { useColorScheme } from "@mui/material/styles"

/** The mode is unknown while server rendering, so both icons are emitted and CSS picks one. */
export function ModeToggle() {
  const { mode, systemMode, setMode } = useColorScheme()
  const current = mode === "system" ? systemMode : mode

  return (
    <IconButton color="primary" aria-label="Toggle dark mode" onClick={() => setMode(current === "dark" ? "light" : "dark")}>
      <Box component="span" sx={(theme) => ({ display: "flex", ...theme.applyStyles("dark", { display: "none" }) })}>
        <DarkMode />
      </Box>
      <Box component="span" sx={(theme) => ({ display: "none", ...theme.applyStyles("dark", { display: "flex" }) })}>
        <LightMode />
      </Box>
    </IconButton>
  )
}
