import Box from "@mui/material/Box"

/** Rays fanning up from the bottom centre. Purely decorative. */
export function Sunburst() {
  const rays = Array.from({ length: 25 }, (_, index) => -90 + index * 7.5)

  return (
    <Box
      component="svg"
      viewBox="-200 -200 400 200"
      aria-hidden
      sx={{ display: "block", width: "100%", maxWidth: 560, mx: "auto", color: "primary.main" }}
    >
      {rays.map((angle, index) => (
        <path
          key={angle}
          d={index % 2 === 0 ? "M -1.5 0 L -5 -195 L 5 -195 L 1.5 0 Z" : "M -0.6 0 L 0 -160 L 0.6 0 Z"}
          transform={`rotate(${angle * 0.96})`}
          fill="currentColor"
          opacity={index % 2 === 0 ? 0.35 : 0.8}
        />
      ))}
      {[34, 48, 58].map((radius) => (
        <path
          key={radius}
          d={`M ${-radius} 0 A ${radius} ${radius} 0 0 1 ${radius} 0`}
          fill={radius === 34 ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
        />
      ))}
    </Box>
  )
}

/** A rule broken by three stepped diamonds. */
export function Divider() {
  const line = { flex: 1, height: 5, borderTop: 1, borderBottom: 1, borderColor: "primary.main" }

  return (
    <Box aria-hidden sx={{ display: "flex", alignItems: "center", gap: 1.5, my: 3, color: "primary.main" }}>
      <Box sx={line} />
      {[7, 11, 7].map((size, index) => (
        <Box key={index} sx={{ width: size, height: size, bgcolor: "currentColor", transform: "rotate(45deg)" }} />
      ))}
      <Box sx={line} />
    </Box>
  )
}
