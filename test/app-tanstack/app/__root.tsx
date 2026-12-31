import { withNextbaseRoot } from '@nextbasecms/tanstack-start/client'
import { createRootRoute, HeadContent, Scripts } from '@tanstack/react-router'

import { HydrationMarker } from '../components/HydrationMarker/index.js'

export const Route = createRootRoute({
  // Single Nextbase integration touch point: `withNextbaseRoot` renders the
  // Nextbase admin document shell on `/admin` routes and our own shell
  // everywhere else. No root loader, no manual theme/html threading.
  shellComponent: withNextbaseRoot(MarketingRoot),
})

function MarketingRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <HydrationMarker />
        <Scripts />
      </body>
    </html>
  )
}
