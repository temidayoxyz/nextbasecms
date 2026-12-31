'use client'
import type { DateFieldClientProps } from 'nextbase'

import { DateTimeField } from '@nextbasecms/ui'
import React from 'react'

export const CustomDateFieldClient: React.FC<DateFieldClientProps> = (props) => {
  return <DateTimeField {...props} />
}
