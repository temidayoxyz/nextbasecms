import type { CollectionConfig } from 'nextbase'

import { createFolderField } from 'nextbase'

import { folderSlug } from '../../shared.js'

export const TranslatedLabels: CollectionConfig = {
  slug: 'translated-labels',
  admin: {
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
    },
    createFolderField({ relationTo: folderSlug }),
  ],
  labels: {
    plural: ({ t }) => t('general:documents'),
    singular: ({ t }) => t('general:document'),
  },
  versions: false,
}
