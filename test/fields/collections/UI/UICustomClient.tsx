'use client'
import type { TextFieldClientProps } from 'nextbase'

import React from 'react'

export const UICustomClient: React.FC<TextFieldClientProps> = ({
  field: {
    name,
    admin: { custom },
  },
}) => {
  return <div id={name}>{custom?.customValue}</div>
}
