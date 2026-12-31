/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. MODIFY AT YOUR OWN RISK. */
import type { ServerFunctionClientArgs } from 'nextbase'

import { createServerFunctionClient } from '@nextbasecms/tanstack-start/client'
import { createServerFn } from '@tanstack/react-start'

type LoadInput = {
  _splat?: string
  search?: Record<string, string | string[]>
}

// Single injection point for the app-owned config + generated importMap, shared
// by all three server functions below.
const getConfig = async () => (await import('@nextbase-config')).default
const getImportMap = async () => (await import('./importMap.js')).importMap

export const loadAdminPageRSC = createServerFn({ method: 'GET' })
  .validator((data: LoadInput): LoadInput => data ?? {})
  .handler(async ({ data }) => {
    const { loadAdminPage } = await import('@nextbasecms/tanstack-start/server')
    return loadAdminPage({
      config: await getConfig(),
      importMap: await getImportMap(),
      search: data.search,
      splat: data._splat,
    })
  })

export const getLayoutDataFn = createServerFn({ method: 'GET' }).handler(async () => {
  const { loadLayoutData } = await import('@nextbasecms/tanstack-start/layouts')
  return loadLayoutData({ config: await getConfig(), importMap: await getImportMap() })
})

const runNextbaseServerFn = createServerFn({ method: 'POST' })
  .validator((args: ServerFunctionClientArgs): ServerFunctionClientArgs => args)
  .handler(async ({ data }) => {
    const { handleServerFunctions } = await import('@nextbasecms/tanstack-start/server')
    return handleServerFunctions({
      args: data.args,
      config: await getConfig(),
      importMap: await getImportMap(),
      locale: data.locale,
      name: data.name,
    })
  })

export const serverFunctionHandler = createServerFunctionClient({
  runServerFn: runNextbaseServerFn,
})
