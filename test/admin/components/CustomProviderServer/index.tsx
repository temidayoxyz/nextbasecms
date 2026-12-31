import type { ServerProps } from 'nextbase'

import { randomUUID } from 'node:crypto'
import React, { Fragment } from 'react'

export const CustomProviderServer: React.FC<{ children: React.ReactNode } & ServerProps> = ({
  children,
  nextbase,
}) => {
  return (
    <Fragment>
      <div
        className="custom-provider-server"
        data-render-id={randomUUID()}
        style={{ display: 'none' }}
      >
        {`This is a custom provider with nextbase: ${Boolean(nextbase)}`}
      </div>
      {children}
    </Fragment>
  )
}
