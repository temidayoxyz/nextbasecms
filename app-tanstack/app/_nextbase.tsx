/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. MODIFY AT YOUR OWN RISK. */
import { nextbaseLayoutRoute } from '@nextbasecms/tanstack-start/client'
import { createFileRoute } from '@tanstack/react-router'

import { getLayoutDataFn, serverFunctionHandler } from './_nextbase/server.functions.js'

const { component: NextbaseProviders, loader } = nextbaseLayoutRoute({
  load: getLayoutDataFn,
  serverFunction: serverFunctionHandler,
})

export const Route = createFileRoute('/_nextbase')({
  component: NextbaseProviders,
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
