import { expect } from 'vitest'

import type { LocalizedPost } from './nextbase-types.js'

import { test } from '../__helpers/int/vitest.js'
import {
  localizedPostsSlug,
  localizedQueryReferencesSlug,
  localizedQueryTargetsSlug,
  relationshipLocalizedSlug,
  spanishLocale,
} from './shared.js'

test.suite('Localized relationship queries', { config: './config.ts' }, () => {
  test('should constrain localized relationship queries for drafts', async ({ nextbase }) => {
    const internalTarget = await nextbase.create({
      collection: localizedQueryTargetsSlug,
      data: { category: 'internal', title: 'Planning' },
      locale: spanishLocale,
      overrideAccess: true,
    })
    const sharedTarget = await nextbase.create({
      collection: localizedQueryTargetsSlug,
      data: { category: 'shared', title: 'Updates' },
      locale: spanishLocale,
      overrideAccess: true,
    })
    const internalReference = await nextbase.create({
      collection: localizedQueryReferencesSlug,
      data: { target: internalTarget.id },
      draft: true,
      locale: spanishLocale,
      overrideAccess: true,
    })
    const sharedReference = await nextbase.create({
      collection: localizedQueryReferencesSlug,
      data: { target: sharedTarget.id },
      draft: true,
      locale: spanishLocale,
      overrideAccess: true,
    })

    const internalResult = await nextbase.find({
      collection: localizedQueryReferencesSlug,
      draft: true,
      locale: spanishLocale,
      overrideAccess: false,
      where: { 'target.title': { equals: 'Planning' } },
    })
    const sharedResult = await nextbase.find({
      collection: localizedQueryReferencesSlug,
      draft: true,
      locale: spanishLocale,
      overrideAccess: false,
      where: { 'target.title': { equals: 'Updates' } },
    })
    const unrestrictedResult = await nextbase.find({
      collection: localizedQueryReferencesSlug,
      draft: true,
      locale: spanishLocale,
      overrideAccess: true,
      where: { 'target.title': { equals: 'Planning' } },
    })
    const allLocalesInternalResult = await nextbase.find({
      collection: localizedQueryReferencesSlug,
      draft: true,
      locale: 'all',
      overrideAccess: false,
      where: { 'target.title.es': { equals: 'Planning' } },
    })
    const allLocalesSharedResult = await nextbase.find({
      collection: localizedQueryReferencesSlug,
      draft: true,
      locale: 'all',
      overrideAccess: false,
      where: { 'target.title.es': { equals: 'Updates' } },
    })

    expect(internalResult.docs).toHaveLength(0)
    expect(sharedResult.docs.map(({ id }) => id)).toEqual([sharedReference.id])
    expect(unrestrictedResult.docs.map(({ id }) => id)).toEqual([internalReference.id])
    expect(allLocalesInternalResult.docs).toHaveLength(0)
    expect(allLocalesSharedResult.docs.map(({ id }) => id)).toEqual([sharedReference.id])
  })

  // An explicit locale must not hide that the path goes into related documents, so a negated
  // operator still matches when any one related document matches.
  test('should match any related document for a negated operator with an explicit locale', async ({
    nextbase,
  }) => {
    const relatedIDs: LocalizedPost['id'][] = []

    for (const title of ['matching', 'other']) {
      const related = await nextbase.create({
        collection: localizedPostsSlug,
        data: { title },
        overrideAccess: true,
      })

      relatedIDs.push(related.id)
    }

    const doc = await nextbase.create({
      collection: relationshipLocalizedSlug,
      data: { relationshipHasMany: relatedIDs },
      overrideAccess: true,
    })

    const result = await nextbase.find({
      collection: relationshipLocalizedSlug,
      overrideAccess: true,
      where: {
        and: [
          { id: { equals: doc.id } },
          { 'relationshipHasMany.en.title': { not_equals: 'matching' } },
        ],
      },
    })

    expect(result.docs.map(({ id }) => id)).toEqual([doc.id])
  })
})
