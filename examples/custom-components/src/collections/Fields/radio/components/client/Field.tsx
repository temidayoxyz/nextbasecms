'use client'
import type { RadioFieldClientProps } from 'nextbase'

import { RadioGroupField } from '@nextbasecms/ui'
import React from 'react'

export const CustomRadioFieldClient: React.FC<RadioFieldClientProps> = (props) => {
  return <RadioGroupField {...props} />
}
