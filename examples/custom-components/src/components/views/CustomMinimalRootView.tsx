import type { AdminViewProps } from 'nextbase'

import { Gutter } from '@nextbasecms/ui'
import { MinimalTemplate } from '@nextbasecms/ui/rsc'
import React from 'react'

export const CustomMinimalRootView: React.FC<AdminViewProps> = () => {
  return (
    <MinimalTemplate>
      <Gutter>
        <h1>Custom Minimal Root View</h1>
        <br />
        <p>This view uses the Minimal Template.</p>
      </Gutter>
    </MinimalTemplate>
  )
}
