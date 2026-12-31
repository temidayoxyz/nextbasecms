import type { LexicalBlockServerProps } from '@nextbasecms/richtext-lexical'

import { BlockCollapsible } from '@nextbasecms/richtext-lexical/client'
import React from 'react'

export const BlockComponentRSC: React.FC<LexicalBlockServerProps> = (props) => {
  const { siblingData } = props

  return (
    <BlockCollapsible>
      <div data-testid="block-rsc-data">Data: {siblingData?.key ?? ''}</div>
    </BlockCollapsible>
  )
}
