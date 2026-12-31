/// <reference types="vite/client" />
/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. MODIFY AT YOUR OWN RISK. */

import { nextbaseLayoutRoute } from '@nextbasecms/tanstack-start/client'
import { createFileRoute } from '@tanstack/react-router'

import { HydrationMarker } from '../components/HydrationMarker/index.js'
import { getLayoutDataFn, serverFunctionHandler } from './_nextbase/server.functions.js'

const { component: NextbaseProviders, loader } = nextbaseLayoutRoute({
  load: getLayoutDataFn,
  serverFunction: serverFunctionHandler,
})

export const Route = createFileRoute('/_nextbase')({
  component: NextbaseLayout,
  head: () => ({
    links: [
      {
        rel: 'preconnect',
        href: 'https://fonts.googleapis.com',
      },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Roboto+Mono:wght@100..700&display=swap',
      },
    ],
  }),
  loader,
})

// `withNextbaseRoot` swaps `__root`'s shell (and its `<HydrationMarker />`) for the
// Nextbase admin document on `/admin` routes, so the marker must be re-mounted here
// for the Playwright hydration-wait wrapper to fire on admin pages.
function NextbaseLayout() {
  return (
    <>
      <NextbaseProviders />
      <HydrationMarker />
    </>
  )
}
