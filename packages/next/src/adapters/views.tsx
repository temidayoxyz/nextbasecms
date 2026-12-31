import type {
  AdminViewAdapter,
  AdminViewServerProps,
  ImportMap,
  MetaConfig,
  SanitizedConfig,
} from 'nextbase'

import { renderNotFoundPage } from '@nextbasecms/ui/views/NotFound/page'
import { renderRoot } from '@nextbasecms/ui/views/Root'
import { defaultAdminViews } from '@nextbasecms/ui/views/Root/adminViews'
import { notFound, redirect } from 'next/navigation.js'
import React from 'react'

import { initAdminContext } from '../utilities/initAdminContext.js'
import { UnmountWhenHidden } from './UnmountWhenHidden/index.js'

export const adminViews: AdminViewAdapter<AdminViewServerProps, MetaConfig> = defaultAdminViews

type PageProps = {
  readonly config: Promise<SanitizedConfig>
  readonly importMap: ImportMap
  readonly params: Promise<{
    segments: string[]
  }>
  readonly searchParams: Promise<{
    [key: string]: string | string[]
  }>
}

// Set by `withNextbase`. Only with `cacheComponents` does Next.js keep hidden pages mounted.
const isCacheComponentsEnabled = process.env.NEXTBASE_CACHE_COMPONENTS_ENABLED === 'true'

export const RootPage = async (props: PageProps) => {
  const page = await renderRoot({ ...props, adminViews, initAdminContext, notFound, redirect })

  return isCacheComponentsEnabled ? <UnmountWhenHidden>{page}</UnmountWhenHidden> : page
}

export const NotFoundPage = async (props: PageProps) => {
  const page = await renderNotFoundPage({ ...props, initAdminContext })

  return isCacheComponentsEnabled ? <UnmountWhenHidden>{page}</UnmountWhenHidden> : page
}
