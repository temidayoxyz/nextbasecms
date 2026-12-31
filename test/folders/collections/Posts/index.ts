import type { CollectionConfig } from 'nextbase'

import { createFolderField } from 'nextbase'

import { folderSlug, postSlug } from '../../shared.js'

export const Posts: CollectionConfig = {
  slug: postSlug,
  admin: {
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
    },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
    },
    createFolderField({ relationTo: folderSlug }),
  ],
  trash: true,
  versions: false,
}
