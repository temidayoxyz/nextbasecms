'use client'
import type { DocumentRootProps } from '@nextbasecms/ui/layouts/DocumentRoot'
import type { ServerFunctionClient } from 'nextbase'

import { DocumentRoot } from '@nextbasecms/ui/layouts/DocumentRoot'
import { HeadContent, lazyRouteComponent, Scripts, useRouterState } from '@tanstack/react-router'
import React from 'react'

import type { LoadLayoutDataResult } from './server.js'

export type NextbaseAdminShellProps = {
  readonly children: React.ReactNode
}

/**
 * The `<html>` document shell for Nextbase admin routes — the TanStack Start
 * equivalent of `@nextbasecms/next`'s root layout `<html>`. Sets
 * `data-theme`/`lang`/`dir` on `<html>` from the server-computed layout data
 * (`getLayoutData`, exposed on the `/_nextbase` route loader), so the admin
 * panel shares document rendering and request preferences with Next's `RootLayout`.
 * A blocking script resolves the fallback theme from the browser preference before first paint.
 */
export function NextbaseAdminShell({ children }: NextbaseAdminShellProps) {
  const documentProps = useRouterState({
    select: (state): Partial<DocumentRootProps> => {
      for (const match of state.matches) {
        const data = match.loaderData as Partial<LoadLayoutDataResult> | undefined

        if (data?.theme && data?.languageCode) {
          return {
            dir: data.dir,
            highContrastMode: data.highContrastMode,
            languageCode: data.languageCode,
            suppressHydrationWarning: data.suppressHydrationWarning,
            theme: data.theme,
            themeSource: data.themeSource ?? 'fallback',
          }
        }
      }

      // No layout data yet (fresh session before the loader resolves): default
      // to `ltr` so the `[dir='ltr']`-scoped admin layout rules (e.g. the
      // document sidebar divider) still match, matching Next's `ltr` default.
      return { dir: 'ltr', suppressHydrationWarning: true, themeSource: 'fallback' }
    },
  })

  return (
    <DocumentRoot {...documentProps} head={<HeadContent />}>
      {children}
      <Scripts />
    </DocumentRoot>
  )
}

export type WithNextbaseRootOptions = {
  /**
   * Path prefix that mounts the Nextbase admin panel (`config.routes.admin`).
   * Routes under it render the Nextbase admin document shell; everything else
   * renders your own shell. Defaults to `'/admin'`.
   */
  adminRoute?: string
}

/**
 * Wraps your application's root document shell so Nextbase owns its own
 * `<html>` chrome on admin routes while your shell renders everywhere else.
 *
 * Attach the result to the root route's `shellComponent`; it is the single
 * integration touch point — no root loader and no manual data threading:
 *
 * ```tsx
 * export const Route = createRootRoute({
 *   shellComponent: withNextbaseRoot(MarketingRoot),
 * })
 * ```
 */
export function withNextbaseRoot(
  RootShell: React.ComponentType<{ children: React.ReactNode }>,
  options: WithNextbaseRootOptions = {},
) {
  const { adminRoute = '/admin' } = options

  return function NextbaseRootShell({ children }: { children: React.ReactNode }) {
    const isAdminRoute = useRouterState({
      select: (s) => {
        const { pathname } = s.location
        return pathname === adminRoute || pathname.startsWith(`${adminRoute}/`)
      },
    })

    if (isAdminRoute) {
      return <NextbaseAdminShell>{children}</NextbaseAdminShell>
    }

    return <RootShell>{children}</RootShell>
  }
}

/**
 * Loader supplied by the app — a TanStack Start `createServerFn` that delegates
 * to `loadLayoutData`.
 */
export type LayoutLoad = (opts?: { signal?: AbortSignal }) => Promise<LoadLayoutDataResult>

// The admin UI loads with the admin routes only, so front-end routes never download it. The
// router preloads lazy route components before rendering, so admin pages don't flash.
const NextbaseLayout = lazyRouteComponent(() => import('./lazy.js'), 'NextbaseLayout')

/**
 * Route options for the Nextbase admin layout (`/_nextbase`). The app supplies
 * `load` (the layout-data server fn) and `serverFunction` (the server-function
 * client wired into `RootProviders`); everything else is adapter-owned.
 */
export function nextbaseLayoutRoute({
  load,
  serverFunction,
}: {
  load: LayoutLoad
  serverFunction: ServerFunctionClient
}) {
  function NextbaseLayoutRoute() {
    return <NextbaseLayout serverFunction={serverFunction} />
  }
  NextbaseLayoutRoute.preload = NextbaseLayout.preload

  // `staleReloadMode` lives on the loader *object* — router-core only reads it
  // off a non-function loader — so stale-match revalidation blocks on the fresh
  // loader instead of flashing stale layout data via the default background SWR.
  return {
    component: NextbaseLayoutRoute,
    loader: {
      handler: ({ abortController }: { abortController: AbortController }) =>
        load({ signal: abortController.signal }),
      staleReloadMode: 'blocking' as const,
    },
  }
}
