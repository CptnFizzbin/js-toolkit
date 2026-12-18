/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ReactNode } from "react"
import { useEffect, useId, useRef, useState, Fragment } from "react"

import { DialogCtrl } from "./dialogCtrl.ts"
import { useManagerInstance } from "./dialogManager.tsx"

interface DialogInstance<TReturn, TProps> {
  key: number
  ctrl: DialogCtrl<TReturn>
  props: TProps
}

/**
 * Rendered by `useDialog` as its `outlet`. Because it sits in the opener's own JSX, it unmounts
 * with the opener, which is when dialogs left open stop counting as open.
 */
function DialogOutlet<TReturn>({ ctrls, children }: { ctrls: ReadonlySet<DialogCtrl<TReturn>>; children: ReactNode }) {
  useEffect(() => () => {
    for (const ctrl of ctrls) ctrl.dispose()
  }, [ctrls])
  return children
}

/**
 * Foundation for reusable `use*Dialog()` hooks. Returns `{ open, outlet }` — `outlet` is a node the
 * caller renders once, anywhere in its own JSX, alongside whatever triggers `open(props)`. When
 * the caller unmounts, `outlet` unmounts with it and dialogs still open stop counting as open.
 *
 * Every `open(props)` call creates and mounts a new instance, with its own controller and its
 * own result, so components with state initialised at first mount (e.g. a form's default values)
 * never go stale across repeated opens with different props. Calling `open` while an instance is
 * still open mounts another one beside it; the open one is left untouched. An instance that has
 * closed is unmounted when the next one opens.
 *
 * @example
 * ```tsx
 * export const useAboutDialog = () => useDialog<void>((ctrl) => <AboutDialog ctrl={ctrl} />)
 *
 * export const useRenameDialog = () => useDialog<string, { currentName: string }>(
 *   (ctrl, props) => <RenameDialog ctrl={ctrl} {...props} />,
 * )
 * ```
 *
 * @public
 */
export function useDialog<TReturn, TProps = void>(
  render: (ctrl: DialogCtrl<TReturn>, props: TProps) => ReactNode,
): { open: (props?: TProps) => Promise<TReturn | undefined>; outlet: ReactNode } {
  const manager = useManagerInstance()
  const [instances, setInstances] = useState<DialogInstance<TReturn, TProps>[]>([])
  const [liveCtrls] = useState(() => new Set<DialogCtrl<TReturn>>())
  const instanceId = useId()
  const nextKey = useRef(0)

  const open = (props?: TProps) => {
    const ctrl = new DialogCtrl<TReturn>(manager)
    const result = ctrl.open()
    const instance = { key: nextKey.current++, ctrl, props: props as TProps }
    liveCtrls.add(ctrl)
    setInstances((current) => [
      ...current.filter((existing) => {
        const stillOpen = existing.ctrl.store.getState().open
        if (!stillOpen) liveCtrls.delete(existing.ctrl)
        return stillOpen
      }),
      instance,
    ])
    return result
  }

  return {
    open,
    outlet: (
      <DialogOutlet ctrls={liveCtrls}>
        {instances.map((instance) => (
          <Fragment key={`${instanceId}-${instance.key}`}>{render(instance.ctrl, instance.props)}</Fragment>
        ))}
      </DialogOutlet>
    ),
  }
}
