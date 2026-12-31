'use client'
import type { TextFieldClientProps } from 'nextbase'

import { TextField, withCondition } from '@nextbasecms/ui'
import React from 'react'

const MyField: React.FC<TextFieldClientProps> = (props) => {
  return <TextField {...props} />
}

export default withCondition(MyField)
