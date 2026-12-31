import type { LexicalInlineBlockServerProps } from '@nextbasecms/richtext-lexical'

import {
  InlineBlockContainer,
  InlineBlockEditButton,
  InlineBlockLabel,
  InlineBlockRemoveButton,
} from '@nextbasecms/richtext-lexical/client'
import React from 'react'

export const BlockComponent: React.FC<LexicalInlineBlockServerProps> = () => {
  return (
    <InlineBlockContainer>
      <p>Test</p>
      <InlineBlockEditButton />
      <InlineBlockLabel />
      <InlineBlockRemoveButton />
    </InlineBlockContainer>
  )
}
