// @ts-expect-error
import { type MongooseAdapter } from '@nextbasecms/db-mongodb'
import { buildConfig, getNextbase } from 'nextbase'
import { expect, vi } from 'vitest'

import { test } from '../__helpers/int/vitest.js'

test.suite(
  'mongodb read path selection',
  { db: (adapter) => adapter === 'mongodb' || adapter === 'mongodb-atlas' },
  () => {
    const createdIDs: (number | string)[] = []

    const getNextbaseInstance = async () =>
      await getNextbase({
        key: '_joinsQueryPath',
        config: await buildConfig({
          secret: '______',
          db: await import('../databaseAdapter.js').then((mod) => mod.databaseAdapter),
          collections: [
            {
              slug: 'categories',
              fields: [
                { name: 'title', type: 'text' },
                {
                  name: 'posts',
                  type: 'join',
                  collection: 'posts',
                  on: 'category',
                },
              ],
              versions: false,
            },
            {
              slug: 'posts',
              fields: [
                {
                  name: 'category',
                  type: 'relationship',
                  relationTo: 'categories',
                },
              ],
              versions: false,
            },
          ],
        }),
      })

    const seedCategory = async () => {
      const nextbase = await getNextbaseInstance()

      const category = await nextbase.create({
        collection: 'categories',
        // @ts-expect-error not generated
        data: { title: 'a' },
        overrideAccess: true,
      })
      createdIDs.push(category.id)

      return {
        adapter: nextbase.db as unknown as MongooseAdapter,
        category,
        nextbase,
      }
    }

    test.afterEach(async () => {
      vi.restoreAllMocks()

      const nextbase = await getNextbaseInstance()

      for (const id of createdIDs) {
        await nextbase.delete({ collection: 'categories', id, overrideAccess: true })
      }

      createdIDs.length = 0
    })

    test('should use Model.paginate when a select excludes every join field', async () => {
      const { adapter, nextbase } = await seedCategory()
      const Model = adapter.collections.categories!

      const aggregateSpy = vi.spyOn(Model, 'aggregate')
      const paginateSpy = vi.spyOn(Model, 'paginate')

      await nextbase.find({
        collection: 'categories',
        limit: 20,
        // @ts-expect-error not generated
        select: { title: true },
        where: { title: { equals: 'a' } },
        overrideAccess: true,
      })

      expect(aggregateSpy).not.toHaveBeenCalled()
      expect(paginateSpy).toHaveBeenCalledTimes(1)
    })

    test('should use Model.paginate when every join is disabled individually', async () => {
      const { adapter, nextbase } = await seedCategory()
      const Model = adapter.collections.categories!

      const aggregateSpy = vi.spyOn(Model, 'aggregate')
      const paginateSpy = vi.spyOn(Model, 'paginate')

      await nextbase.find({
        collection: 'categories',
        // @ts-expect-error not generated
        joins: { posts: false },
        limit: 20,
        where: { title: { equals: 'a' } },
        overrideAccess: true,
      })

      expect(aggregateSpy).not.toHaveBeenCalled()
      expect(paginateSpy).toHaveBeenCalledTimes(1)
    })

    test('should use Model.findOne for findByID when a select excludes every join field', async () => {
      const { adapter, category, nextbase } = await seedCategory()
      const Model = adapter.collections.categories!

      const aggregateSpy = vi.spyOn(Model, 'aggregate')
      const findOneSpy = vi.spyOn(Model, 'findOne')

      await nextbase.findByID({
        collection: 'categories',
        id: category.id,
        // @ts-expect-error not generated
        select: { title: true },
        overrideAccess: true,
      })

      expect(aggregateSpy).not.toHaveBeenCalled()
      expect(findOneSpy).toHaveBeenCalledTimes(1)
    })

    test('should still use Model.aggregate when a join field is actually selected', async () => {
      const { adapter, nextbase } = await seedCategory()
      const Model = adapter.collections.categories!

      const aggregateSpy = vi.spyOn(Model, 'aggregate')
      const paginateSpy = vi.spyOn(Model, 'paginate')

      await nextbase.find({
        collection: 'categories',
        limit: 20,
        where: { title: { equals: 'a' } },
        overrideAccess: true,
      })

      expect(aggregateSpy).toHaveBeenCalledTimes(1)
      expect(paginateSpy).not.toHaveBeenCalled()
    })
  },
)
