import type { CollectionConfig } from 'nextbase'

import { lexicalEditor, TableFeature } from '@nextbasecms/richtext-lexical'

export const OnDemandOutsideForm: CollectionConfig = {
  slug: 'OnDemandOutsideForm',
  fields: [
    {
      name: 'json',
      type: 'json',
      admin: {
        components: {
          Field: './collections/OnDemandOutsideForm/Component.js#Component',
        },
      },
    },
    {
      name: 'hiddenAnchor',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ rootFeatures }) => [...rootFeatures, TableFeature()],
      }),
      admin: {
        hidden: true,
      },
    },
  ],
  versions: false,
}
