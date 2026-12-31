'use client'
import type { EmailFieldClientProps } from 'nextbase'

import { EmailField } from '@nextbasecms/ui'
import React from 'react'

export const CustomEmailFieldClient: React.FC<EmailFieldClientProps> = (props) => {
  return <EmailField {...props} />
}
