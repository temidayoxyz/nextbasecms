'use client'

import type { DefaultNodeTypes } from '@nextbasecms/richtext-lexical'
import type { JSONFieldClientProps } from 'nextbase'
import type React from 'react'

import { buildEditorState, RenderLexical } from '@nextbasecms/richtext-lexical/client'

import { lexicalFullyFeaturedSlug } from '../../slugs.js'

export const Component: React.FC<JSONFieldClientProps> = () => {
  return (
    <div>
      Fully-Featured Component:
      <RenderLexical
        initialValue={buildEditorState<DefaultNodeTypes>({ text: 'defaultValue' })}
        name="json"
        schemaPath={`collection.${lexicalFullyFeaturedSlug}.richText`}
      />
    </div>
  )
}
