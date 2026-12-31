import { expect } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import {
  defaultLocale,
  globalWithDraftsSlug,
  publicationAccessSlug,
  spanishLocale,
} from './shared.js'

test.suite('Localized publication access', { config: './config.ts' }, () => {
  test('should preserve inaccessible collection locales when unpublishing with locale all', async ({
    nextbase,
  }) => {
    const doc = await nextbase.create({
      collection: publicationAccessSlug as any,
      data: { _status: 'published', title: 'filtered published' },
      locale: 'xx',
      overrideAccess: true,
      publishAllLocales: false,
    })

    const updated = await nextbase.update({
      id: doc.id,
      collection: publicationAccessSlug as any,
      data: {},
      locale: 'all',
      overrideAccess: true,
      unpublishAllLocales: true,
    })
    expect(updated._status.xx).toBe('published')

    const unpublished = await nextbase.findByID({
      id: doc.id,
      collection: publicationAccessSlug as any,
      draft: false,
      locale: 'all',
      overrideAccess: true,
    })
    expect(unpublished._status[defaultLocale]).toBe('draft')
    expect(unpublished._status[spanishLocale]).toBe('draft')
    expect(unpublished._status.xx).toBe('published')
  })

  test('should preserve inaccessible global locales when unpublishing with locale all', async ({
    nextbase,
  }) => {
    await nextbase.updateGlobal({
      slug: globalWithDraftsSlug,
      data: { _status: 'published', text: 'filtered published' },
      locale: 'xx',
      overrideAccess: true,
      publishAllLocales: false,
    })

    const updated = await nextbase.updateGlobal({
      slug: globalWithDraftsSlug,
      data: {},
      locale: 'all',
      overrideAccess: true,
      unpublishAllLocales: true,
    })
    expect(updated._status.xx).toBe('published')

    const unpublished = await nextbase.findGlobal({
      slug: globalWithDraftsSlug,
      draft: false,
      locale: 'all',
      overrideAccess: true,
    })
    expect(unpublished._status[defaultLocale]).toBe('draft')
    expect(unpublished._status[spanishLocale]).toBe('draft')
    expect(unpublished._status.xx).toBe('published')
  })

  test('should preserve inaccessible collection locales during an all-locale draft save', async ({
    nextbase,
  }) => {
    const doc = await nextbase.create({
      collection: publicationAccessSlug as any,
      data: { _status: 'published', title: 'filtered published' },
      locale: 'xx',
      overrideAccess: true,
      publishAllLocales: false,
    })

    await nextbase.update({
      id: doc.id,
      collection: publicationAccessSlug as any,
      data: {},
      locale: 'all',
      overrideAccess: true,
      publishAllLocales: true,
    })

    const updated = await nextbase.update({
      id: doc.id,
      collection: publicationAccessSlug as any,
      data: { _status: 'draft' },
      draft: true,
      locale: 'all',
      overrideAccess: true,
    })

    expect(updated._status[defaultLocale]).toBe('draft')
    expect(updated._status[spanishLocale]).toBe('draft')
    expect(updated._status.xx).toBe('published')
  })

  test('should preserve inaccessible global locales during an all-locale draft save', async ({
    nextbase,
  }) => {
    await nextbase.updateGlobal({
      slug: globalWithDraftsSlug,
      data: { _status: 'published', text: 'filtered published' },
      locale: 'xx',
      overrideAccess: true,
      publishAllLocales: false,
    })

    await nextbase.updateGlobal({
      slug: globalWithDraftsSlug,
      data: {},
      locale: 'all',
      overrideAccess: true,
      publishAllLocales: true,
    })

    const updated = await nextbase.updateGlobal({
      slug: globalWithDraftsSlug,
      data: { _status: 'draft' },
      draft: true,
      locale: 'all',
      overrideAccess: true,
    })

    expect(updated._status[defaultLocale]).toBe('draft')
    expect(updated._status[spanishLocale]).toBe('draft')
    expect(updated._status.xx).toBe('published')
  })
})
