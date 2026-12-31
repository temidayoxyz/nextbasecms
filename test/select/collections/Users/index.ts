import type { CollectionConfig } from 'nextbase'

export const UsersCollection: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  fields: [
    {
      name: 'name',
      type: 'text',
      defaultValue: 'Nextbase dev',
    },
    {
      name: 'number',
      type: 'number',
      defaultValue: 42,
    },
  ],
  versions: false,
}
