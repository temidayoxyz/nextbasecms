/// <reference types="vite/client" />
/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. MODIFY AT YOUR OWN RISK. */

import { nextbaseLayoutRoute } from '@nextbasecms/tanstack-start/client'
import { createFileRoute } from '@tanstack/react-router'

import { HydrationMarker } from '../components/HydrationMarker/index.js'
import { getLayoutDataFn, serverFunctionHandler } from './_nextbase/server.functions.js'

// Registers the active suite's `createServerFn` definitions, if it has any. Resolved by
// `vite.tanstack.config.ts` to `test/<suite>/tanstackServerFunctions.ts`, or to a stub.
//
// A server function is only added to an environment's resolver manifest when that
// environment transforms the module defining it, and only route modules are reached early
// enough for the RSC manifest — the one serving the server-function RPC — to include them.
// A suite's functions are otherwise imported solely by its client components, which the RSC
// build replaces with client references, so calling one in a production build fails with
// "Server function info not found".
import '@nextbase-suite-server-functions'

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
