import { setImmediate } from "node:timers"

import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

const flushSetImmediate = () => new Promise<void>((resolve) => setImmediate(resolve))

afterEach(() => {
  cleanup()
})

afterEach(async () => {
  // React's scheduler queues work via Node's setImmediate. In the happy-dom environment, callbacks that fire after
  // window teardown throw "window is not defined", so flush every queued cycle before the environment is torn down.
  await flushSetImmediate()
  await flushSetImmediate()
})
