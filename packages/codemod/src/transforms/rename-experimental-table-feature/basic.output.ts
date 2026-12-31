import type { CollectionConfig } from 'nextbase'

import { TableFeature, FixedToolbarFeature, lexicalEditor } from '@nextbasecms/richtext-lexical'

export const RichText: CollectionConfig = {
  fields: [
    {
      name: 'content',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
          ...defaultFeatures,
          FixedToolbarFeature(),
          TableFeature(),
        ],
      }),
    },
  ],
  slug: 'richtext',
}
