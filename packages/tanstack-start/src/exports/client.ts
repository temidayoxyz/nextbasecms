'use client'

export {
  type LayoutLoad,
  NextbaseAdminShell,
  type NextbaseAdminShellProps,
  nextbaseLayoutRoute,
  withNextbaseRoot,
  type WithNextbaseRootOptions,
} from '../adapters/layout/index.js'
export {
  type AdminLoad,
  nextbaseAdminIndexRoute,
  nextbaseAdminSplatRoute,
} from '../adapters/views/index.js'
export { createServerFunctionClient } from '../utilities/serverFunctionClient.js'
