import type { ConfigObject } from "@eslint/core"

/** @public */
export type ProfileOptions<TExtra extends object = never> =
  | boolean
  | ({ enabled?: boolean } & Partial<TExtra>)

/** @internal */
export function createProfileFactory<TExtra extends object = never>(factoryFn: (opts?: Partial<TExtra>) => ConfigObject[]) {
  return {
    create: (profileOpts: ProfileOptions<TExtra> = true): ConfigObject[] => {
      if (typeof profileOpts === "boolean") {
        return profileOpts ? factoryFn() : []
      }

      const { enabled = true, ...opts } = profileOpts
      return enabled ? factoryFn(opts as Partial<TExtra>) : []
    },
  }
}
