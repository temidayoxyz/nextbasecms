import type { CollectionConfig } from 'nextbase'

import { draftVersionsSlug } from '../../slugs.js'

const DraftVersions: CollectionConfig = {
  slug: draftVersionsSlug,
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'createdAt'],
  },
  versions: {
    drafts: true,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'content',
      type: 'textarea',
    },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'users',
    },
  ],
}

export default DraftVersions
