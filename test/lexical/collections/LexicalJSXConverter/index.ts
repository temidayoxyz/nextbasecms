import type { CollectionConfig } from 'nextbase'

import { DebugJsxConverterFeature, lexicalEditor } from '@nextbasecms/richtext-lexical'

import { lexicalJSXConverterSlug } from '../../slugs.js'

export const LexicalJSXConverter: CollectionConfig = {
  slug: lexicalJSXConverterSlug,
  fields: [
    {
      name: 'richText',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [...defaultFeatures, DebugJsxConverterFeature()],
      }),
    },
  ],
  versions: false,
}
