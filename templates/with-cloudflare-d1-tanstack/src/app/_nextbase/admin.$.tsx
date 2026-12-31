/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. MODIFY AT YOUR OWN RISK. */
import nextbaseStyles from '@nextbasecms/ui/css/app.css?url'
import { nextbaseAdminSplatRoute } from '@nextbasecms/tanstack-start/client'
import { createFileRoute } from '@tanstack/react-router'

import customStyles from './custom.css?url'
import { loadAdminPageRSC } from './server.functions.js'

const adminRoute = nextbaseAdminSplatRoute({ load: loadAdminPageRSC })

export const Route = createFileRoute('/_nextbase/admin/$')({
  ...adminRoute,
  head: (context) => {
    const adminHead = adminRoute.head(context)

    return {
      ...adminHead,
      links: [
        ...adminHead.links,
        { rel: 'stylesheet', href: nextbaseStyles },
        { rel: 'stylesheet', href: customStyles },
      ],
    }
  },
})
