import { createTheme } from "@mui/material/styles"

import type { DocsConfig, DocsPalette } from "#/config.ts"

export const DISPLAY_FONT = "\"Limelight\", \"Poiret One\", serif"
export const HEADING_FONT = "\"Poiret One\", \"Josefin Sans\", sans-serif"
export const BODY_FONT = "\"Josefin Sans\", \"Century Gothic\", sans-serif"

export const COLOR_ATTRIBUTE = "data-mui-color-scheme"

type Palette = Required<Omit<DocsPalette, "background" | "text">> & {
  background: { default: string; paper: string }
  text: { primary: string; secondary: string }
}

const LIGHT: Palette = {
  primary: "#7a5a12",
  secondary: "#0f5c55",
  background: { default: "#f7f1e1", paper: "#fffaed" },
  text: { primary: "#1b1a17", secondary: "#55503f" },
  divider: "rgba(122, 90, 18, 0.4)",
}

const DARK: Palette = {
  primary: "#d4af55",
  secondary: "#4fb3a5",
  background: { default: "#0b111c", paper: "#111a2a" },
  text: { primary: "#f2e8cf", secondary: "#bcb297" },
  divider: "rgba(212, 175, 85, 0.35)",
}

/** A mode's palette: its own colours, then those for both modes, then the defaults. */
function palette(defaults: Palette, options: DocsConfig["theme"], mode: DocsPalette = {}) {
  return {
    palette: {
      primary: { main: mode.primary ?? options.primary ?? defaults.primary },
      secondary: { main: mode.secondary ?? options.secondary ?? defaults.secondary },
      background: { ...defaults.background, ...mode.background },
      text: { ...defaults.text, ...mode.text },
      divider: mode.divider ?? defaults.divider,
    },
  }
}

export function createDecoTheme(options: DocsConfig["theme"]) {
  return createTheme({
    cssVariables: { colorSchemeSelector: COLOR_ATTRIBUTE },
    colorSchemes: {
      light: palette(LIGHT, options, options.light),
      dark: palette(DARK, options, options.dark),
    },
    shape: { borderRadius: 0 },
    typography: {
      fontFamily: BODY_FONT,
      h1: { fontFamily: HEADING_FONT },
      h2: { fontFamily: HEADING_FONT },
      h3: { fontFamily: HEADING_FONT },
      h4: { fontFamily: HEADING_FONT },
      h5: { fontFamily: HEADING_FONT },
      h6: { fontFamily: HEADING_FONT },
      button: { letterSpacing: "0.18em", fontWeight: 600 },
    },
  })
}
