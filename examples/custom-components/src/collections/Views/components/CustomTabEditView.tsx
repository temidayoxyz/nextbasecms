import type { ServerSideEditViewProps } from 'nextbase'

import { Gutter } from '@nextbasecms/ui'
import React from 'react'

export const CustomTabEditView: React.FC<ServerSideEditViewProps> = () => {
  return (
    <Gutter>
      <h1>Custom Tab Edit View</h1>
    </Gutter>
  )
}
