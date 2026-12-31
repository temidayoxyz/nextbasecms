'use client'
import type { BlocksFieldClientProps } from 'nextbase'

import { BlocksField } from '@nextbasecms/ui'
import React from 'react'

export const CustomBlocksFieldClient: React.FC<BlocksFieldClientProps> = (props) => {
  return <BlocksField {...props} />
}
