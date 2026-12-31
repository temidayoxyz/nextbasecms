'use client'

import type { LexicalInlineBlockClientProps } from '@nextbasecms/richtext-lexical'

import { useFormFields } from '@nextbasecms/ui'
import React from 'react'

export const LabelComponent: React.FC<LexicalInlineBlockClientProps> = () => {
  const key = useFormFields(([fields]) => fields.key)

  return <div>{(key?.value as string) ?? '<no value>'}yaya</div>
}
