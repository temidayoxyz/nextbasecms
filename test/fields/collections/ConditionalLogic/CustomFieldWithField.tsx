'use client'
import type { TextFieldClientProps } from 'nextbase'

import { TextField } from '@nextbasecms/ui'
import React from 'react'

const CustomFieldWithField: React.FC<TextFieldClientProps> = (props) => {
  return <TextField {...props} />
}

export default CustomFieldWithField
