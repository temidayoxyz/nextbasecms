import type { Nextbase } from 'nextbase'

import { createNextbaseRequest } from 'nextbase'
import { getLLMInstructions } from 'nextbase/internal'
import { instructionsCollectionSlug } from 'nextbase/shared'
import { expect, vi } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { devUser } from '../credentials.js'

test.suite('LLM instruction target access', { config: './config.ts' }, () => {
  test.afterEach(() => {
    vi.restoreAllMocks()
  })

  test('should not grant access to another entity type with the same slug', async ({ nextbase }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })

    // Simulate an instruction record left over from a previously configured global.
    await nextbase.db.create({
      collection: instructionsCollectionSlug,
      data: { id: 'global-pages', entitySlug: 'pages', entityType: 'global' },
    })

    const { docs } = await nextbase.find({
      collection: instructionsCollectionSlug,
      overrideAccess: false,
      user,
      where: { entitySlug: { equals: 'pages' } },
    })

    expect(docs).toEqual([
      expect.objectContaining({
        id: 'collection-pages',
        entitySlug: 'pages',
        entityType: 'collection',
      }),
    ])
    await expect(
      nextbase.update({
        id: 'global-pages',
        collection: instructionsCollectionSlug,
        data: { additionalInstructions: null },
        overrideAccess: false,
        user,
      }),
    ).rejects.toThrow()
  })

  test('should return configured instructions without logging an error when all target reads are denied', async ({
    nextbase,
  }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })

    for (const target of [...nextbase.config.collections, ...nextbase.config.globals]) {
      if (target.slug !== instructionsCollectionSlug) {
        vi.spyOn(target.access, 'read').mockResolvedValue(false)
      }
    }

    const logger = vi.spyOn(nextbase.logger, 'error')
    const req = await createNextbaseRequest({ nextbase, user })
    const instructions = await getLLMInstructions({ slug: 'pages', type: 'collection', req })

    expect(instructions).toBe(nextbase.collections.pages.config.llmInstructions)
    expect(logger).not.toHaveBeenCalled()
  })

  for (const target of [
    { slug: 'pages', type: 'collection' },
    { slug: 'site-settings', type: 'global' },
  ] as const) {
    const id = `${target.type}-${target.slug}`
    const getTargetConfig = ({ nextbase }: { nextbase: Nextbase }) =>
      target.type === 'collection'
        ? nextbase.collections[target.slug].config
        : nextbase.config.globals.find(({ slug }) => slug === target.slug)!

    test(`should omit ${target.type} instructions from lists when target read access is denied`, async ({
      nextbase,
    }) => {
      const { user } = await nextbase.login({ collection: 'users', data: devUser })

      vi.spyOn(getTargetConfig({ nextbase }).access, 'read').mockResolvedValue(false)

      const result = await nextbase.find({
        collection: instructionsCollectionSlug,
        overrideAccess: false,
        pagination: false,
        user,
      })

      expect(result.docs.map(({ id }) => id)).not.toContain(id)
      expect(result.docs.map(({ id }) => id)).toContain('collection-users')
    })

    test(`should deny direct reads of ${target.type} instructions without target read access`, async ({
      nextbase,
    }) => {
      const { user } = await nextbase.login({ collection: 'users', data: devUser })

      vi.spyOn(getTargetConfig({ nextbase }).access, 'read').mockResolvedValue(false)

      await expect(
        nextbase.findByID({
          id,
          collection: instructionsCollectionSlug,
          overrideAccess: false,
          user,
        }),
      ).rejects.toThrow()
    })

    for (const deniedOperation of ['read', 'update'] as const) {
      test(`should deny editing ${target.type} instructions without target ${deniedOperation} access`, async ({
        nextbase,
      }) => {
        const { user } = await nextbase.login({ collection: 'users', data: devUser })

        await nextbase.findByID({
          id,
          collection: instructionsCollectionSlug,
          overrideAccess: false,
          user,
        })

        vi.spyOn(getTargetConfig({ nextbase }).access, deniedOperation).mockResolvedValue(false)

        await expect(
          nextbase.update({
            id,
            collection: instructionsCollectionSlug,
            data: { additionalInstructions: null },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow()
      })
    }

    test(`should allow conditional ${target.type} access without applying target document filters to instructions`, async ({
      nextbase,
    }) => {
      const { user } = await nextbase.login({ collection: 'users', data: devUser })
      const targetConfig = getTargetConfig({ nextbase })
      const readAccess = vi
        .spyOn(targetConfig.access, 'read')
        .mockResolvedValue({ title: { equals: 'An accessible document' } })
      const updateAccess = vi
        .spyOn(targetConfig.access, 'update')
        .mockResolvedValue({ title: { equals: 'An editable document' } })
      const doc = await nextbase.findByID({
        id,
        collection: instructionsCollectionSlug,
        overrideAccess: false,
        user,
      })
      const updated = await nextbase.update({
        id: doc.id,
        collection: instructionsCollectionSlug,
        data: { additionalInstructions: null },
        overrideAccess: false,
        user,
      })

      expect(updated.id).toBe(id)
      for (const access of [readAccess, updateAccess]) {
        expect(access).toHaveBeenCalledWith(
          expect.objectContaining({ id: undefined, slug: target.slug, data: undefined }),
        )
      }
    })
  }
})
