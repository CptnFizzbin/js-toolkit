/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { act, render, screen } from "@testing-library/react"
import { useState } from "react"
import { describe, expect, it } from "vitest"

import { DialogCtrlProvider, useOpenDialogCount } from "./dialogManager.tsx"
import { useDialog } from "./useDialog.tsx"

function MountCounter({ onMount }: { onMount: () => void }) {
  useState(onMount)
  return null
}

function OpenCount() {
  return <output>{useOpenDialogCount()}</output>
}

function Harness({ onMount, onResult, onError }: {
  onMount: () => void
  onResult: (result: string | undefined) => void
  onError: (error: unknown) => void
}) {
  const dialog = useDialog<string, { label: string }>((ctrl, { label }) => (
    <div>
      <MountCounter onMount={onMount} />
      <span>{label}</span>
      <button onClick={() => ctrl.close(label)}>{`close ${label}`}</button>
    </div>
  ))

  const openWith = async (label: string) => {
    try {
      onResult(await dialog.open({ label }))
    } catch (error) {
      onError(error)
    }
  }

  return (
    <>
      <button onClick={() => openWith("first")}>open first</button>
      <button onClick={() => openWith("second")}>open second</button>
      {dialog.outlet}
    </>
  )
}

describe("useDialog opened twice", () => {
  const click = (name: string) => act(() => screen.getByRole("button", { name }).click())

  it("mounts a second instance beside the open one instead of throwing", async () => {
    // Arrange
    const errors: unknown[] = []
    render(<Harness onMount={() => {}} onResult={() => {}} onError={(error) => errors.push(error)} />)
    await click("open first")

    // Act
    await click("open second")

    // Assert
    expect(errors).toEqual([])
    expect(screen.getByText("first")).toBeTruthy()
    expect(screen.getByText("second")).toBeTruthy()
  })

  it("leaves the open instance mounted, without remounting it", async () => {
    // Arrange
    let mounts = 0
    render(<Harness onMount={() => mounts++} onResult={() => {}} onError={() => {}} />)
    await click("open first")

    // Act
    await click("open second")

    // Assert
    expect(mounts).toBe(2)
  })

  it("resolves each open() with its own instance's close value", async () => {
    // Arrange
    const results: (string | undefined)[] = []
    render(<Harness onMount={() => {}} onResult={(result) => results.push(result)} onError={() => {}} />)
    await click("open first")
    await click("open second")

    // Act
    await click("close second")
    await click("close first")

    // Assert
    expect(results).toEqual(["second", "first"])
  })

  it("unmounts a closed instance when the next one opens", async () => {
    // Arrange
    render(<Harness onMount={() => {}} onResult={() => {}} onError={() => {}} />)
    await click("open first")
    await click("close first")

    // Act
    await click("open second")

    // Assert
    expect(screen.queryByText("first")).toBeNull()
    expect(screen.getByText("second")).toBeTruthy()
  })

  it("counts every open instance, and none once the owner unmounts", async () => {
    // Arrange
    const { rerender } = render(<DialogCtrlProvider><OpenCount /><Harness onMount={() => {}} onResult={() => {}} onError={() => {}} /></DialogCtrlProvider>)
    await click("open first")
    await click("open second")
    const countWhileOpen = screen.getByRole("status").textContent

    // Act
    rerender(<DialogCtrlProvider><OpenCount /></DialogCtrlProvider>)

    // Assert
    expect(countWhileOpen).toBe("2")
    expect(screen.getByRole("status").textContent).toBe("0")
  })
})
