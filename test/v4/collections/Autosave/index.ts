import type { CollectionConfig } from 'nextbase'

import { autosaveSlug } from '../../slugs.js'

const Autosave: CollectionConfig = {
  slug: autosaveSlug,
  admin: {
    useAsTitle: 'title',
  },
  versions: {
    drafts: {
      autosave: true,
    },
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
  ],
}

export default Autosave
