'use client'

import type { TextFieldClientProps } from 'nextbase'

import { TextField } from '@nextbasecms/ui'
import React from 'react'

export const CustomField: React.FC<TextFieldClientProps> = (props) => {
  return (
    <div data-testid="custom-field">
      <TextField {...props} />
    </div>
  )
}
