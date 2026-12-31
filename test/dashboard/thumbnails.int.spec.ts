/* eslint vitest/no-standalone-expect: ["error", { "additionalTestBlockFunctions": ["test"] }] -- Tests use the shared fixture wrapper. */
import { fileURLToPath } from 'node:url'
import { createNextbaseRequest } from 'nextbase'
import { PREFERENCE_KEYS } from 'nextbase/shared'
import { expect } from 'vitest'

// eslint-disable-next-line nextbase/no-relative-monorepo-imports -- Exercise the internal server handler against the real database.
import { getActivityWidgetDocs } from '../../packages/ui/src/widgets/Activity/utils/getActivityWidgetDocs.js'
import { test } from '../__helpers/int/vitest.js'

test.suite('Dashboard upload thumbnails', { config: './config.ts' }, () => {
  const uploads: Array<{ collection: 'media' | 'media-alt'; id: number | string }> = []

  test.afterEach(async ({ nextbase }) => {
    for (const upload of uploads.splice(0)) {
      await nextbase.delete({ ...upload, overrideAccess: true })
    }
  })

  test('should populate thumbnail metadata despite a minimal upload defaultPopulate', async ({
    nextbase,
  }) => {
    const owner = await nextbase.create({
      collection: 'users',
      data: { email: 'thumbnail-pages@nextbasecms.com', password: 'test' },
      overrideAccess: true,
    })
    const user = { ...owner, collection: 'users' as const }
    const media = await nextbase.create({
      collection: 'media',
      data: {},
      filePath: fileURLToPath(new URL('../select/image.jpg', import.meta.url)),
      overrideAccess: false,
      user,
    })

    uploads.push({ id: media.id, collection: 'media' })
    expect(media.thumbnailURL || media.url).toBeTruthy()
    const document = await nextbase.create({
      collection: 'draft-posts',
      data: { cover: media.id, title: 'Thumbnail with limited population' },
      draft: true,
      overrideAccess: false,
      user,
    })

    for (const key of [PREFERENCE_KEYS.PINNED_DOCUMENTS, PREFERENCE_KEYS.RECENTLY_VIEWED]) {
      await nextbase.create({
        collection: 'nextbase-preferences',
        data: { key, value: { items: [{ id: document.id, collectionSlug: 'draft-posts' }] } },
        overrideAccess: false,
        user,
      })
    }
    const req = await createNextbaseRequest({ nextbase, req: { user } })

    for (const type of ['pinned', 'recents'] as const) {
      const result = await getActivityWidgetDocs({ type, limit: 4, page: 1, req })

      expect(result.items).toHaveLength(1)
      expect(result.items[0].thumbnailURL).toBe(media.thumbnailURL || media.url)
    }
  })

  test('should generate upload URLs when the title is not the filename', async ({ nextbase }) => {
    const owner = await nextbase.create({
      collection: 'users',
      data: { email: 'thumbnail-filename@nextbasecms.com', password: 'test' },
      overrideAccess: true,
    })
    const user = { ...owner, collection: 'users' as const }
    const media = await nextbase.create({
      collection: 'media-alt',
      data: { description: 'Title from a custom field' },
      filePath: fileURLToPath(new URL('../select/image.jpg', import.meta.url)),
      overrideAccess: false,
      user,
    })

    uploads.push({ id: media.id, collection: 'media-alt' })
    await nextbase.create({
      collection: 'nextbase-preferences',
      data: {
        key: PREFERENCE_KEYS.PINNED_DOCUMENTS,
        value: { items: [{ id: media.id, collectionSlug: 'media-alt' }] },
      },
      overrideAccess: false,
      user,
    })
    const req = await createNextbaseRequest({ nextbase, req: { user } })
    const result = await getActivityWidgetDocs({ type: 'pinned', limit: 4, page: 1, req })

    expect(result.items[0]).toMatchObject({
      thumbnailURL: media.url,
      title: 'Title from a custom field',
    })
    expect(media.url).toBeTruthy()
  })

  test('should retain custom callback fields for direct and populated upload thumbnails', async ({
    nextbase,
  }) => {
    const owner = await nextbase.create({
      collection: 'users',
      data: { email: 'thumbnail-callback@nextbasecms.com', password: 'test' },
      overrideAccess: true,
    })
    const user = { ...owner, collection: 'users' as const }
    const previewURL = '/custom-document-preview.png'
    const media = await nextbase.create({
      collection: 'media',
      data: { previewURL },
      filePath: fileURLToPath(new URL('../select/image.jpg', import.meta.url)),
      overrideAccess: false,
      user,
    })

    uploads.push({ id: media.id, collection: 'media' })
    const document = await nextbase.create({
      collection: 'draft-posts',
      data: { cover: media.id, title: 'Custom thumbnail callback' },
      draft: true,
      overrideAccess: false,
      user,
    })
    const items = [
      { id: media.id, collectionSlug: 'media' },
      { id: document.id, collectionSlug: 'draft-posts' },
    ]

    for (const key of [PREFERENCE_KEYS.PINNED_DOCUMENTS, PREFERENCE_KEYS.RECENTLY_VIEWED]) {
      await nextbase.create({
        collection: 'nextbase-preferences',
        data: { key, value: { items } },
        overrideAccess: false,
        user,
      })
    }
    const req = await createNextbaseRequest({ nextbase, req: { user } })

    for (const type of ['pinned', 'recents'] as const) {
      const result = await getActivityWidgetDocs({ type, limit: 4, page: 1, req })

      expect(result.items.map(({ thumbnailURL }) => thumbnailURL)).toEqual([previewURL, previewURL])
    }
  })
})
