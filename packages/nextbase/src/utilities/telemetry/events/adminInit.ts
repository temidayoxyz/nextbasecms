import type { Nextbase } from '../../../index.js'
import type { NextbaseRequest } from '../../../types/index.js'

import { sendTelemetryEvent } from '../index.js'
import { oneWayHash } from '../oneWayHash.js'

export type AdminInitEvent = {
  domainID?: string
  type: 'admin-init'
  userID?: string
}

type Args = {
  headers: Request['headers']
  nextbase: Nextbase
  user: NextbaseRequest['user']
}
export const adminInit = ({ headers, nextbase, user }: Args): void => {
  const host = headers.get('host')

  let domainID: string
  let userID: string

  if (host) {
    domainID = oneWayHash(host, nextbase.secret)
  }

  if (user?.id) {
    userID = oneWayHash(String(user.id), nextbase.secret)
  }

  void sendTelemetryEvent({
    event: {
      type: 'admin-init',
      domainID: domainID!,
      userID: userID!,
    },
    nextbase,
  })
}
