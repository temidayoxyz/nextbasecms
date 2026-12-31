'use client'
import type { TextFieldClientProps } from 'nextbase'

import { TextField } from '@nextbasecms/ui'
import React from 'react'

export const CustomClientField: React.FC<TextFieldClientProps> = (props) => {
  return <TextField {...props} />
}
