/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. MODIFY AT YOUR OWN RISK. */
import { nextbaseApiHandlers } from '@nextbasecms/tanstack-start/routes'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_nextbase/api/$')({
  server: {
    handlers: nextbaseApiHandlers({
      getConfig: async () => (await import('@nextbase-config')).default,
    }),
  },
})
