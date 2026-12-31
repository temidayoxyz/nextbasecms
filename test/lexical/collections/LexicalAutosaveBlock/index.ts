import type { CollectionConfig } from 'nextbase'

import { BlocksFeature, lexicalEditor } from '@nextbasecms/richtext-lexical'

import { lexicalAutosaveBlockSlug } from '../../slugs.js'

export const LexicalAutosaveBlock: CollectionConfig = {
  slug: lexicalAutosaveBlockSlug,
  versions: {
    drafts: {
      autosave: {
        interval: 100,
      },
    },
  },
  fields: [
    {
      name: 'content',
      type: 'richText',
      editor: lexicalEditor({
        features: [
          BlocksFeature({
            blocks: [
              {
                slug: 'blockWithRichText',
                fields: [
                  {
                    name: 'nestedRichText',
                    type: 'richText',
                    editor: lexicalEditor(),
                  },
                ],
              },
            ],
          }),
        ],
      }),
    },
  ],
}
