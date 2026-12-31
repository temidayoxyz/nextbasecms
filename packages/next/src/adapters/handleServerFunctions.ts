import { createServerFunctionHandler } from '@nextbasecms/ui/serverFunctions'

import { initAdminContext } from '../utilities/initAdminContext.js'

export const handleServerFunctions = createServerFunctionHandler({
  initAdminContext: ({ configPromise, importMap, overrides }) =>
    initAdminContext({ configPromise, importMap, key: 'RootLayout', overrides }),
})
