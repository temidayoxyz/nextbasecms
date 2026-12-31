'use client'
import type { CodeFieldClientProps } from 'nextbase'

import { CodeField } from '@nextbasecms/ui'
import React from 'react'

export const CustomCodeFieldClient: React.FC<CodeFieldClientProps> = (props) => {
  return <CodeField {...props} />
}
