import { createNextbaseRequest } from 'nextbase'
import { expect } from 'vitest'

import { test } from '../__helpers/int/vitest.js'

// D1 allows at most 100 bound parameters per query. One more document than that is enough to hit it
// wherever Nextbase binds one parameter per ID or value.
const overLimit = 101

test.suite(
  'database - d1 bound parameters limit',
  { config: './config.ts', db: (adapter) => adapter === 'd1' },
  () => {
    test('should query `in` and `not_in` lists longer than the limit', async ({ nextbase }) => {
      const docs = await Promise.all(
        Array.from({ length: overLimit }, (_, i) =>
          nextbase.create({
            collection: 'simple',
            data: { text: `text-${i}` },
            overrideAccess: true,
          }),
        ),
      )
      const texts = docs.map((doc) => doc.text!)

      const inResult = await nextbase.find({
        collection: 'simple',
        overrideAccess: true,
        pagination: false,
        where: { text: { in: texts } },
      })

      expect(inResult.totalDocs).toBe(overLimit)

      const notInResult = await nextbase.find({
        collection: 'simple',
        overrideAccess: true,
        pagination: false,
        where: { text: { not_in: texts.slice(1) } },
      })

      expect(notInResult.docs.map((doc) => doc.id)).toEqual([docs[0]!.id])
    })

    test('should bulk update and delete documents while checking their locks', async ({
      nextbase,
    }) => {
      // `nextbase-locked-documents.document` relates to every collection, so the lock check binds each
      // ID once per collection.
      const docs = await Promise.all(
        Array.from({ length: overLimit }, () =>
          nextbase.create({ collection: 'simple', data: {}, overrideAccess: true }),
        ),
      )
      const ids = docs.map((doc) => doc.id)

      const updated = await nextbase.update({
        collection: 'simple',
        data: { text: 'updated' },
        overrideAccess: true,
        overrideLock: false,
        where: { id: { in: ids } },
      })

      expect(updated.errors).toEqual([])
      expect(updated.docs).toHaveLength(overLimit)

      const deleted = await nextbase.delete({
        collection: 'simple',
        overrideAccess: true,
        overrideLock: false,
        where: { id: { in: ids } },
      })

      expect(deleted.errors).toEqual([])
      expect(deleted.docs).toHaveLength(overLimit)
    })

    test('should find and delete documents matched through a joined table', async ({ nextbase }) => {
      // Querying a localized field joins the locales table, so Nextbase first selects the matching
      // IDs and then fetches or deletes the documents by those IDs.
      await Promise.all(
        Array.from({ length: overLimit }, () =>
          nextbase.create({
            collection: 'simple-localized',
            data: { text: 'joined' },
            locale: 'en',
            overrideAccess: true,
          }),
        ),
      )

      const found = await nextbase.find({
        collection: 'simple-localized',
        locale: 'en',
        overrideAccess: true,
        pagination: false,
        where: { text: { equals: 'joined' } },
      })

      expect(found.totalDocs).toBe(overLimit)

      await nextbase.db.deleteMany({
        collection: 'simple-localized',
        req: await createNextbaseRequest({ locale: 'en', nextbase }),
        where: { text: { equals: 'joined' } },
      })

      const { totalDocs } = await nextbase.count({
        collection: 'simple-localized',
        overrideAccess: true,
      })

      expect(totalDocs).toBe(0)
    })
  },
)
