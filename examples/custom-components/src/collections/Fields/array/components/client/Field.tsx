'use client'
import type { ArrayFieldClientProps } from 'nextbase'

import { ArrayField } from '@nextbasecms/ui'
import React from 'react'

export const CustomArrayFieldClient: React.FC<ArrayFieldClientProps> = (props) => {
  return <ArrayField {...props} />
}
