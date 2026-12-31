'use client'

import type { NotFoundRouteProps } from '@tanstack/react-router'

import { NotFoundClient, useRouteTransition } from '@nextbasecms/ui'
import { useLoaderData } from '@tanstack/react-router'
import { Fragment, useDeferredValue, useLayoutEffect } from 'react'

export function AdminPage() {
  // Note: React key intentionally omitted here so the persistent template (nav, header) doesn't remount and flash on navigation.
  // The per-route view key is attached server-side to the view subtree instead, via `renderRoot`'s `key` in `loadAdminPage`.
  const data = useLoaderData({ strict: false })

  // Route state comes from an external store, so a new RSC nextbase that suspends
  // on code-split client references can reveal the router's null fallback.
  // Keep the current nextbase painted until the next one is renderable.
  const rscNextbase = useDeferredValue(data?.rscNextbase)
  const { holdRouteTransition } = useRouteTransition()
  const isRscNextbaseDeferred = rscNextbase !== data?.rscNextbase

  // Register before the router acknowledges this commit so navigation can await the deferred view.
  useLayoutEffect(() => {
    if (!isRscNextbaseDeferred) {
      return
    }

    const releaseRouteTransition = holdRouteTransition()

    return () => releaseRouteTransition()
  }, [holdRouteTransition, isRscNextbaseDeferred])

  return <Fragment>{rscNextbase?.page}</Fragment>
}

type AdminNotFoundData = { routeKey?: string; rscNextbase?: { page: React.ReactNode } }

export function AdminNotFound({ data }: NotFoundRouteProps) {
  // TanStack exposes not-found data as unknown; this route only receives the shape thrown below.
  const { routeKey, rscNextbase } = (data ?? {}) as AdminNotFoundData
  if (!rscNextbase) {
    return <NotFoundClient />
  }
  return <Fragment key={routeKey}>{rscNextbase.page}</Fragment>
}
