import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Typography from "@mui/material/Typography"
import { RiNotification3Line } from "@remixicon/react"
import { useState } from "react"

/** A button that shows that pages are hydrated in the browser. */
export function Bell() {
  const [count, setCount] = useState(0)

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 2, my: 2 }}>
      <Button variant="outlined" startIcon={<RiNotification3Line size={18} />} onClick={() => setCount(count + 1)}>Ring the bell</Button>
      <Typography role="status">{`Rung ${count} times`}</Typography>
    </Box>
  )
}
