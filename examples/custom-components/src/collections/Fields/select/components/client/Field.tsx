'use client'
import type { SelectFieldClientProps } from 'nextbase'

import { SelectField } from '@nextbasecms/ui'
import React from 'react'

export const CustomSelectFieldClient: React.FC<SelectFieldClientProps> = (props) => {
  return <SelectField {...props} />
}
