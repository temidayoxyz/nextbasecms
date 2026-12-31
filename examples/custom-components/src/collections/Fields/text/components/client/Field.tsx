'use client'
import type { TextFieldClientProps } from 'nextbase'

import { TextField } from '@nextbasecms/ui'
import React from 'react'

export const CustomTextFieldClient: React.FC<TextFieldClientProps> = (props) => {
  return <TextField {...props} />
}
