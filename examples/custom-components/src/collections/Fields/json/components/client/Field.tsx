'use client'
import type { JSONFieldClientProps } from 'nextbase'

import { JSONField } from '@nextbasecms/ui'
import React from 'react'

export const CustomJSONFieldClient: React.FC<JSONFieldClientProps> = (props) => {
  return <JSONField {...props} />
}
