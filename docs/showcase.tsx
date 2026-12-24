import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Typography from "@mui/material/Typography"
import { RiNotification3Line } from "@remixicon/react"
import { useState } from "react"

import { createPage, Divider, Hero, Prose } from "@cptn-fizzbin/codex-docs/ui"

function Bell() {
  const [count, setCount] = useState(0)

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
      <Button variant="outlined" startIcon={<RiNotification3Line size={18} />} onClick={() => setCount(count + 1)}>Ring the bell</Button>
      <Typography role="status">{`Rung ${count} times`}</Typography>
    </Box>
  )
}

export default createPage({
  config: { title: "Component showcase", navLabel: "Showcase" },
  render: ({ base }) => (
    <>
      <Hero
        title="Component showcase"
        tagline="This page is a React component"
        actions={[{ label: "Read the guide", href: `${base}tooling/codex-docs/` }]}
      />
      <Typography variant="h4" component="h2" id="interactive" color="primary" gutterBottom>
        Interactive
      </Typography>
      <Bell />
      <Divider />
      <Prose>
        <h2 id="prose">Prose</h2>
        <p>
          Wrap content in <code>Prose</code> to give it the typography of a markdown page.
        </p>
      </Prose>
    </>
  ),
})
