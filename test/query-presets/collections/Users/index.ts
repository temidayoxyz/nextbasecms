import type { CollectionConfig } from 'nextbase'

import { roles } from '../../fields/roles.js'
import { usersSlug } from '../../slugs.js'

export const Users: CollectionConfig = {
  slug: usersSlug,
  admin: {
    useAsTitle: 'name',
  },
  auth: true,
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    roles,
  ],
  versions: false,
}
