import type { CollectionConfig } from 'nextbase'

import { usersSlug } from '../shared.js'

export const Users: CollectionConfig = {
  slug: usersSlug,
  auth: true,
  fields: [],
  versions: false,
}
