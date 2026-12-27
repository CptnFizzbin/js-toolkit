import { describe, expect, it } from "vitest"

import { createDecoTheme } from "./theme.ts"

interface Scheme {
  palette: {
    primary: { main: string }
    secondary: { main: string }
    background: { default: string; paper: string }
    text: { primary: string; secondary: string }
    divider: string
  }
}

const palettes = (options: Parameters<typeof createDecoTheme>[0]) => {
  const { colorSchemes } = createDecoTheme(options) as ReturnType<typeof createDecoTheme> & { colorSchemes: Record<"light" | "dark", Scheme> }
  return { light: colorSchemes.light.palette, dark: colorSchemes.dark.palette }
}

describe("createDecoTheme", () => {
  it("uses the top-level colours in both modes", () => {
    const { light, dark } = palettes({ defaultMode: "system", primary: "#111111", secondary: "#222222" })

    expect([light.primary.main, dark.primary.main]).toEqual(["#111111", "#111111"])
    expect([light.secondary.main, dark.secondary.main]).toEqual(["#222222", "#222222"])
    expect([light.background.default, dark.background.default]).toEqual(["#f7f1e1", "#0b111c"])
  })

  it("lets each mode set its own colours, keeping the rest", () => {
    const { light, dark } = palettes({
      defaultMode: "system",
      primary: "#111111",
      light: { background: { default: "#ffffff" }, text: { primary: "#000000" } },
      dark: { primary: "#333333", background: { paper: "#444444" }, divider: "#555555" },
    })

    expect([light.primary.main, dark.primary.main]).toEqual(["#111111", "#333333"])
    expect([light.background.default, light.background.paper]).toEqual(["#ffffff", "#fffaed"])
    expect([dark.background.default, dark.background.paper]).toEqual(["#0b111c", "#444444"])
    expect([light.text.primary, light.text.secondary]).toEqual(["#000000", "#55503f"])
    expect(dark.divider).toBe("#555555")
  })
})
