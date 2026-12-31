'use client'
import type { TextFieldClientProps } from 'nextbase'
import type React from 'react'

import { TextField } from '@nextbasecms/ui'

export const CustomTextField: React.FC<TextFieldClientProps> = (props) => {
  return <TextField {...props} />
}
