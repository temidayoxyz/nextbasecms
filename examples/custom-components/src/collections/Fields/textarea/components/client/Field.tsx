'use client'
import type { TextareaFieldClientProps } from 'nextbase'

import { TextareaField } from '@nextbasecms/ui'
import React from 'react'

export const CustomTextareaFieldClient: React.FC<TextareaFieldClientProps> = (props) => {
  return <TextareaField {...props} />
}
