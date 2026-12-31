import type { DocumentPreferences, Nextbase, User } from 'nextbase'

import { sanitizeID } from '../utilities/sanitizeID.js'

type Args = {
  collectionSlug?: string
  globalSlug?: string
  id?: number | string
  nextbase: Nextbase
  user: User
}

export const getDocPreferences = async ({
  id,
  collectionSlug,
  globalSlug,
  nextbase,
  user,
}: Args): Promise<DocumentPreferences> => {
  let preferencesKey

  if (collectionSlug && id) {
    preferencesKey = `collection-${collectionSlug}-${id}`
  }

  if (globalSlug) {
    preferencesKey = `global-${globalSlug}`
  }

  if (preferencesKey) {
    const preference = (await nextbase.findOne({
      collection: 'nextbase-preferences',
      depth: 0,
      overrideAccess: true,
      where: {
        and: [
          {
            key: {
              equals: preferencesKey,
            },
          },
          {
            'user.relationTo': {
              equals: user.collection,
            },
          },
          {
            'user.value': {
              equals: sanitizeID(user.id),
            },
          },
        ],
      },
    })) as unknown as { value: DocumentPreferences } | null

    if (preference?.value) {
      return preference.value
    }
  }

  return { fields: {} }
}
