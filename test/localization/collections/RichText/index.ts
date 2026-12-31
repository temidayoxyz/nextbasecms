import type { CollectionConfig } from 'nextbase/types'

import { FixedToolbarFeature, lexicalEditor, TreeViewFeature } from '@nextbasecms/richtext-lexical'

export const richTextSlug = 'richText'

export const RichTextCollection: CollectionConfig = {
  slug: richTextSlug,
  fields: [
    {
      name: 'lexical',
      type: 'richText',
      localized: true,
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
          ...defaultFeatures,
          FixedToolbarFeature(),
          TreeViewFeature(),
        ],
      }),
    },
  ],
  versions: false,
}
