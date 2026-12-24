import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { Linter } from "eslint"
import { describe, expect, it, vi } from "vitest"

import { react } from "./react.ts"

const code = `
import React from "react"
class Widget extends React.Component {
  componentDidMount() { this.setState({ count: this.state.count + 1 }) }
  render() { return <div key="1">{[1].map((i) => <span>{i}</span>)}<img/></div> }
}
export const Button = React.forwardRef((props) => <Widget {...props} value={{}}></Widget>)
`

describe("react profile", () => {
  it("can run every eslint-plugin-react rule", () => {
    // Arrange
    const projectDir = mkdtempSync(path.join(tmpdir(), "react-profile-"))
    writeFileSync(path.join(projectDir, "package.json"), JSON.stringify({ dependencies: { react: "^19.0.0" } }))
    vi.spyOn(process, "cwd").mockReturnValue(projectDir)
    const configs = react.create()
    const plugin = configs.find((config) => config.plugins?.react)?.plugins?.react
    const rules = Object.fromEntries(Object.keys(plugin?.rules ?? {}).map((name) => [`react/${name}`, "error" as const]))
    vi.restoreAllMocks()
    rmSync(projectDir, { recursive: true })

    // Act
    const lint = () => new Linter().verify(
      code,
      [...configs, { files: ["**/*.jsx"], languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } }, rules }],
      "widget.jsx",
    )

    // Assert
    expect(Object.keys(rules)).not.toHaveLength(0)
    expect(lint).not.toThrow()
  })
})
