import "@fontsource/josefin-sans/latin-400.css"
import "@fontsource/josefin-sans/latin-600.css"
import "@fontsource/josefin-sans/latin-700.css"
import "@fontsource/limelight/latin-400.css"
import "@fontsource/poiret-one/latin-400.css"

import createCache from "@emotion/cache"
import { CacheProvider } from "@emotion/react"
import { hydrateRoot } from "react-dom/client"

import { App } from "./components/app.tsx"
import type { ClientData } from "./types.ts"

const data = JSON.parse(document.getElementById("page-data")!.textContent) as ClientData

hydrateRoot(
  document.getElementById("root")!,
  <CacheProvider value={createCache({ key: "deco" })}>
    <App data={data} />
  </CacheProvider>,
)
