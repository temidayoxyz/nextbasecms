import type { CollectionConfig } from 'nextbase'

import { localizedFieldAccessSlug } from '../../shared.js'

export const LocalizedFieldAccess: CollectionConfig = {
  slug: localizedFieldAccessSlug,
  access: {
    create: () => true,
    read: () => true,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      localized: true,
    },
    {
      name: 'notes',
      type: 'text',
      access: {
        read: ({ req: { user } }) => Boolean(user),
      },
      localized: true,
    },
  ],
}
