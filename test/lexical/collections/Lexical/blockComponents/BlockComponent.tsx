'use client'

import type { LexicalBlockClientProps } from '@nextbasecms/richtext-lexical'

import {
  BlockCollapsible,
  BlockEditButton,
  BlockRemoveButton,
} from '@nextbasecms/richtext-lexical/client'
import { useFormFields } from '@nextbasecms/ui'
import React from 'react'

export const BlockComponent: React.FC<LexicalBlockClientProps> = () => {
  const key = useFormFields(([fields]) => fields.key)

  return (
    <BlockCollapsible>
      MY BLOCK COMPONENT. Value: {(key?.value as string) ?? '<no value>'}
      Edit: <BlockEditButton />
      <BlockRemoveButton />
    </BlockCollapsible>
  )
}
