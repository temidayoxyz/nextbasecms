'use client'
import type { NumberFieldClientProps } from 'nextbase'

import { NumberField } from '@nextbasecms/ui'
import React from 'react'

export const CustomNumberFieldClient: React.FC<NumberFieldClientProps> = (props) => {
  return <NumberField {...props} />
}
