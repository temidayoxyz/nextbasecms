import type { ServerAdapter } from 'nextbase'
import type { InitAdminContextArgs } from 'nextbase/internal'

import { getRequest } from '@tanstack/react-start/server'
import { initAdminContext as initNextbaseAdminContext } from 'nextbase/internal'

// Registers the dev reload strategy before `initNextbaseAdminContext` can build an instance.
// Side-effect only, and a no-op outside of dev serve.
import './devConfigReload.server.js'
import { tanstackServerAdapter } from '../adapters/server.js'

type TanStackInitAdminContextArgs = {
  serverAdapter?: ServerAdapter
} & Omit<InitAdminContextArgs, 'cache' | 'requestURL' | 'serverAdapter'>

export const initAdminContext = ({
  serverAdapter = tanstackServerAdapter,
  ...args
}: TanStackInitAdminContextArgs) =>
  initNextbaseAdminContext({
    ...args,
    requestURL: getRequest().url,
    serverAdapter,
  })
