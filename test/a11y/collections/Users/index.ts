import type { CollectionConfig } from 'nextbase'

export const usersSlug = 'users'

export const UsersCollection: CollectionConfig = {
  slug: usersSlug,
  admin: { useAsTitle: 'email' },
  auth: { useAPIKey: true },
  fields: [],
}
