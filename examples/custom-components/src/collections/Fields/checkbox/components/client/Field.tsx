'use client'
import type { CheckboxFieldClientProps } from 'nextbase'

import { CheckboxField } from '@nextbasecms/ui'
import React from 'react'

export const CustomCheckboxFieldClient: React.FC<CheckboxFieldClientProps> = (props) => {
  return <CheckboxField {...props} />
}
