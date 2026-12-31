import type { ServerSideEditViewProps } from 'nextbase'

import { Gutter } from '@nextbasecms/ui'
import React from 'react'

export const CustomRootEditView: React.FC<ServerSideEditViewProps> = () => {
  return (
    <Gutter>
      <h1>Custom Root Edit View</h1>
    </Gutter>
  )
}
