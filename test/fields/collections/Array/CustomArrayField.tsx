'use client'
import type { ArrayFieldClientProps } from 'nextbase'
import type React from 'react'

import { ArrayField } from '@nextbasecms/ui'

export const CustomArrayField: React.FC<ArrayFieldClientProps> = (props) => {
  return (
    <div id="custom-array-field">
      <ArrayField {...props} />
    </div>
  )
}
