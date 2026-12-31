import type { CollectionConfig } from 'nextbase'

import { EXPERIMENTAL_TableFeature, FixedToolbarFeature, lexicalEditor } from '@nextbasecms/richtext-lexical'

export const RichText: CollectionConfig = {
  fields: [
    {
      name: 'content',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
          ...defaultFeatures,
          FixedToolbarFeature(),
          EXPERIMENTAL_TableFeature(),
        ],
      }),
    },
  ],
  slug: 'richtext',
}
