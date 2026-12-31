import type { CollectionConfig } from 'nextbase'

import { firstUsersSlug } from '../shared.js'

export const FirstUsers: CollectionConfig = {
  slug: firstUsersSlug,
  auth: true,
  fields: [
    {
      name: 'restrictedField',
      type: 'text',
      access: {
        read: () => false,
      },
    },
  ],
}
