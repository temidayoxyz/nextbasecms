import { APIError } from 'nextbase'
import { expect, vi } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { postsSlug, updateShapesSlug } from './config.js'

test.suite('Local API - findOne', { config: './config.ts' }, () => {
  test('should return the first document matching the where query in sort order', async ({
    nextbase,
  }) => {
    await nextbase.create({ collection: postsSlug, data: { number: 1, title: 'match' } })
    await nextbase.create({ collection: postsSlug, data: { number: 3, title: 'match' } })
    await nextbase.create({ collection: postsSlug, data: { number: 5, title: 'other' } })

    const post = await nextbase.findOne({
      collection: postsSlug,
      overrideAccess: true,
      sort: '-number',
      where: { title: { equals: 'match' } },
    })

    expect(post?.number).toBe(3)
  })

  test('should return null when no document matches', async ({ nextbase }) => {
    await nextbase.create({ collection: postsSlug, data: { title: 'exists' } })

    const post = await nextbase.findOne({
      collection: postsSlug,
      overrideAccess: true,
      where: { title: { equals: 'does-not-exist' } },
    })

    expect(post).toBeNull()
  })

  test('should query the database with limit 1 and pagination disabled', async ({ nextbase }) => {
    await nextbase.create({ collection: postsSlug, data: { title: 'a' } })
    await nextbase.create({ collection: postsSlug, data: { title: 'b' } })

    const findSpy = vi.spyOn(nextbase.db, 'find')
    const countSpy = vi.spyOn(nextbase.db, 'count')

    await nextbase.findOne({ collection: postsSlug, overrideAccess: true })

    const findArgs = findSpy.mock.calls[0]?.[0]
    const countCalls = countSpy.mock.calls.length

    findSpy.mockRestore()
    countSpy.mockRestore()

    expect(findArgs).toMatchObject({ limit: 1, pagination: false })
    expect(countCalls).toBe(0)
  })

  test('should apply field-level read access when overrideAccess is false', async ({ nextbase }) => {
    await nextbase.create({
      collection: postsSlug,
      data: { restrictedField: 'secret', title: 'restricted' },
    })

    const post = await nextbase.findOne({
      collection: postsSlug,
      overrideAccess: false,
      where: { title: { equals: 'restricted' } },
    })

    expect(post?.title).toBe('restricted')
    expect(post).not.toHaveProperty('restrictedField')
  })

  test('should return only selected fields', async ({ nextbase }) => {
    await nextbase.create({
      collection: postsSlug,
      data: { description: 'desc', title: 'selected' },
    })

    const post = await nextbase.findOne({
      collection: postsSlug,
      overrideAccess: true,
      select: { title: true },
      where: { title: { equals: 'selected' } },
    })

    expect(post).toStrictEqual({ id: post?.id, title: 'selected' })
  })

  test('should return the latest draft when draft is true', async ({ nextbase }) => {
    const created = await nextbase.create({
      collection: updateShapesSlug,
      data: { _status: 'published', number: 1 },
    })

    await nextbase.update({
      id: created.id,
      collection: updateShapesSlug,
      data: { number: 2 },
      draft: true,
    })

    const published = await nextbase.findOne({
      collection: updateShapesSlug,
      overrideAccess: true,
      where: { id: { equals: created.id } },
    })
    const draft = await nextbase.findOne({
      collection: updateShapesSlug,
      draft: true,
      overrideAccess: true,
      where: { id: { equals: created.id } },
    })

    expect(published?.number).toBe(1)
    expect(draft?.number).toBe(2)
  })

  test.describe('unique', () => {
    test('should return the document when exactly one matches', async ({ nextbase }) => {
      await nextbase.create({ collection: postsSlug, data: { title: 'only-one' } })

      const post = await nextbase.findOne({
        collection: postsSlug,
        overrideAccess: true,
        unique: true,
        where: { title: { equals: 'only-one' } },
      })

      expect(post?.title).toBe('only-one')
    })

    test('should throw when more than one document matches', async ({ nextbase }) => {
      await nextbase.create({ collection: postsSlug, data: { title: 'duplicate' } })
      await nextbase.create({ collection: postsSlug, data: { title: 'duplicate' } })

      await expect(
        nextbase.findOne({
          collection: postsSlug,
          overrideAccess: true,
          unique: true,
          where: { title: { equals: 'duplicate' } },
        }),
      ).rejects.toThrow(APIError)
    })

    test('should return null instead of throwing when disableErrors is true', async ({
      nextbase,
    }) => {
      await nextbase.create({ collection: postsSlug, data: { title: 'duplicate' } })
      await nextbase.create({ collection: postsSlug, data: { title: 'duplicate' } })

      const post = await nextbase.findOne({
        collection: postsSlug,
        disableErrors: true,
        overrideAccess: true,
        unique: true,
        where: { title: { equals: 'duplicate' } },
      })

      expect(post).toBeNull()
    })
  })
})
