import path from 'path'
import { fileURLToPath } from 'url'
import { validate as uuidValidate } from 'uuid'
import { expect } from 'vitest'

import { test } from '../__helpers/int/vitest.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

process.env.NEXTBASE_CONFIG_PATH = path.join(dirname, 'config.ts')

test.suite(
  'UUID v7 idType (postgres)',
  { config: './config.ts', db: (adapter) => adapter === 'postgres-uuidv7' },
  () => {
    test('should expose uuidv7 adapter idType', ({ nextbase }) => {
      expect(nextbase.db.idType).toBe('uuidv7')
    })

    test('should create a document with a valid UUID v7 default id', async ({ nextbase }) => {
      const doc = await nextbase.create({
        collection: 'posts',
        data: { title: 'uuid v7 post' },
        overrideAccess: true,
      })

      expect(typeof doc.id).toBe('string')
      expect(uuidValidate(doc.id)).toBe(true)
      expect(doc.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      )
      expect(doc.id.charAt(14)).toBe('7')
    })

    test('should order ids lexicographically for consecutive creates', async ({ nextbase }) => {
      const first = await nextbase.create({
        collection: 'posts',
        data: { title: 'first' },
        overrideAccess: true,
      })
      const second = await nextbase.create({
        collection: 'posts',
        data: { title: 'second' },
        overrideAccess: true,
      })

      expect(second.id > first.id).toBe(true)
    })

    test('should findByID with generated id', async ({ nextbase }) => {
      const created = await nextbase.create({
        collection: 'posts',
        data: { title: 'find me' },
        overrideAccess: true,
      })

      const found = await nextbase.findByID({
        collection: 'posts',
        id: created.id,
        overrideAccess: true,
      })

      expect(found.id).toBe(created.id)
      expect(found.title).toBe('find me')
    })

    test('should resolve relationship to category', async ({ nextbase }) => {
      const category = await nextbase.create({
        collection: 'categories',
        data: { name: 'Cat A' },
        overrideAccess: true,
      })
      const article = await nextbase.create({
        collection: 'articles',
        data: {
          title: 'Article 1',
          category: category.id,
        },
        depth: 1,
        overrideAccess: true,
      })

      expect(article.category).toMatchObject({ id: category.id })
    })

    test('should query by id equals', async ({ nextbase }) => {
      const created = await nextbase.create({
        collection: 'posts',
        data: { title: 'query by id' },
        overrideAccess: true,
      })

      const res = await nextbase.find({
        collection: 'posts',
        where: { id: { equals: created.id } },
        overrideAccess: true,
      })

      expect(res.docs).toHaveLength(1)
      expect(res.docs[0].id).toBe(created.id)
    })
  },
)
