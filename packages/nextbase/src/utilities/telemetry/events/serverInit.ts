import type { Nextbase } from '../../../index.js'

import { sendTelemetryEvent } from '../index.js'

export type ServerInitEvent = {
  type: 'server-init'
}

export const serverInit = (nextbase: Nextbase): void => {
  void sendTelemetryEvent({
    event: {
      type: 'server-init',
    },
    nextbase,
  })
}
