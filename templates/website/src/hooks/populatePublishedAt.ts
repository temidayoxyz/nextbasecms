import type { CollectionBeforeChangeHook } from 'payload'

import type { Page } from '../payload-types'

export const populatePublishedAt: CollectionBeforeChangeHook<Page> = ({
  data,
  draft,
  originalDoc,
}) => {
  if (draft || data._status !== 'published' || data.publishedAt || originalDoc?.publishedAt) {
    return data
  }

  return { ...data, publishedAt: new Date().toISOString() }
}
