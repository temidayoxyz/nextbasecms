import type { MongooseAdapter } from '@nextbasecms/db-mongodb'
import type { PostgresAdapter } from '@nextbasecms/db-postgres'
import type { Table } from 'drizzle-orm'
import type {
  CollectionSlug,
  DataFromCollectionSlug,
  PaginatedDocs,
  Nextbase,
  NextbaseRequest,
  TypeWithID,
  ValidationError,
  Where,
} from 'nextbase'

import {
  migrateRelationshipsV2_V3,
  migrateVersionsV1_V2,
} from '@nextbasecms/db-mongodb/migration-utils'
import { randomUUID } from 'crypto'
import { sql } from 'drizzle-orm'
import * as drizzlePg from 'drizzle-orm/pg-core'
import * as drizzleSqlite from 'drizzle-orm/sqlite-core'
import fs from 'fs'
import mongoose, { Types } from 'mongoose'
import path from 'path'
import {
  commitTransaction,
  initTransaction,
  isolateObjectProperty,
  killTransaction,
  QueryError,
} from 'nextbase'
import { assert } from 'ts-essentials'
import { fileURLToPath } from 'url'
import { expect } from 'vitest'

import type { Global2, Post } from './nextbase-types.js'

import { sanitizeQueryValue } from '../../packages/db-mongodb/src/queries/sanitizeQueryValue.js'
import { test } from '../__helpers/int/vitest.js'
import { removeFiles } from '../__helpers/shared/removeFiles.js'
import { devUser } from '../credentials.js'
import {
  customGlobalSlug,
  customIDsSlug,
  customSchemaSlug,
  defaultValuesSlug,
  errorOnUnnamedFieldsSlug,
  fieldsPersistanceSlug,
  postsSlug,
  relationASlug,
  relationBSlug,
  writeInputSlug,
} from './shared.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
let user: Record<string, unknown> & TypeWithID
let token: string
const collection = postsSlug
const title = 'title'
process.env.NEXTBASE_CONFIG_PATH = path.join(dirname, 'config.ts')

test.suite('database', { config: './config.ts', resetBetweenTests: false }, () => {
  test.beforeAll(async ({ nextbaseInstance: nextbase, restClientInstance: restClient }) => {
    nextbase.db.migrationDir = path.join(dirname, './migrations')

    await restClient.login({
      slug: 'users',
      credentials: devUser,
    })

    const loginResult = await nextbase.login({
      collection: 'users',
      data: {
        email: devUser.email,
        password: devUser.password,
      },
      overrideAccess: true,
    })

    user = loginResult.user
    token = loginResult.token
  })

  test.options(
    'should preserve nested input and logical row IDs when saving a version',
    { db: 'all' },
    async ({ nextbase }) => {
      const parent = await nextbase.db.create({
        collection: writeInputSlug,
        data: { title: 'Parent document' },
      })

      const versionData = {
        title: 'Version document',
        layout: [
          {
            id: '000000000000000000000001',
            blockType: 'content',
            items: [
              {
                id: '000000000000000000000002',
                settings: { label: 'Shared label' },
                translations: { en: { label: 'English' }, es: { label: 'Spanish' } },
              },
            ],
          },
          {
            id: '000000000000000000000003',
            blockType: 'content',
            items: [
              {
                id: '000000000000000000000002',
                settings: { label: 'Second block' },
                translations: { en: { label: 'Second' }, es: { label: 'Segundo' } },
              },
            ],
          },
        ],
      }

      const original = structuredClone(versionData)

      const timestamp = new Date().toISOString()

      try {
        const version = await nextbase.db.createVersion({
          autosave: false,
          collectionSlug: writeInputSlug,
          createdAt: timestamp,
          parent: parent.id,
          updatedAt: timestamp,
          versionData,
        })

        expect(versionData).toEqual(original)

        const stored = await nextbase.db.findVersions({
          collection: writeInputSlug,
          limit: 1,
          where: { id: { equals: version.id } },
        })

        expect(stored.docs).toHaveLength(1)
        expect(stored.docs[0]?.version).toMatchObject(original)
      } finally {
        await nextbase.db.deleteVersions({
          collection: writeInputSlug,
          where: { parent: { equals: parent.id } },
        })
        await nextbase.db.deleteMany({
          collection: writeInputSlug,
          where: { id: { equals: parent.id } },
        })
      }
    },
  )

  test.options.describe(
    'connection pool',
    {
      db: (adapter) => adapter.startsWith('postgres') || adapter === 'supabase',
    },
    () => {
      test('should not leave a client checked out after connecting', async ({ nextbase }) => {
        const { pool } = nextbase.db as unknown as PostgresAdapter

        // Awaiting a query guarantees the pool has been used and that nothing is
        // in flight while the counts below are read.
        await nextbase.count({ collection: 'simple', overrideAccess: true })

        expect(pool.totalCount).toBeGreaterThan(0)

        // `connect` acquires a client to verify connectivity and to listen for
        // ECONNRESET. Failing to release it pins that client for the lifetime of
        // the process, so `pool.end()` never drains after `nextbase.destroy()`.
        expect(pool.totalCount - pool.idleCount).toBe(0)
      })
    },
  )

  test.describe('id type', () => {
    test('should sanitize incoming IDs if ID type is number', async ({ restClient }) => {
      const created = await restClient
        .POST(`/posts`, {
          body: JSON.stringify({
            title: 'post to test that ID comes in as proper type',
          }),
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        .then((res) => res.json())

      const { doc: updated } = await restClient
        .PATCH(`/posts/${created.doc.id}`, {
          body: JSON.stringify({
            title: 'hello',
          }),
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        .then((res) => res.json())

      expect(updated.id).toStrictEqual(created.doc.id)
    })

    test('should create with generated ID text from hook', async ({ nextbase }) => {
      const doc = await nextbase.create({
        collection: 'custom-ids',
        data: {},
        overrideAccess: true,
      })

      expect(doc.id).toBeDefined()
    })

    test('should not create duplicate versions with custom id type', async ({ nextbase }) => {
      const doc = await nextbase.create({
        collection: 'custom-ids',
        data: {
          title: 'hey',
        },
        overrideAccess: true,
      })

      await nextbase.update({
        id: doc.id,
        collection: 'custom-ids',
        data: {},
        overrideAccess: true,
      })

      await nextbase.update({
        id: doc.id,
        collection: 'custom-ids',
        data: {},
        overrideAccess: true,
      })

      const versionsQuery = await nextbase.db.findVersions({
        collection: 'custom-ids',
        req: {},
        where: {
          latest: {
            equals: true,
          },
          'version.title': {
            equals: 'hey',
          },
        },
      })

      expect(versionsQuery.totalDocs).toStrictEqual(1)
    })

    test('should not accidentally treat nested id fields as custom id', ({ nextbase }) => {
      expect(nextbase.collections['fake-custom-ids'].customIDType).toBeUndefined()
    })

    test('should not overwrite supplied block and array row IDs on create', async ({ nextbase }) => {
      const arrayRowID = '67648ed5c72f13be6eacf24e'
      const blockID = '6764de9af79a863575c5f58c'

      const doc = await nextbase.create({
        collection: postsSlug,
        data: {
          arrayWithIDs: [
            {
              id: arrayRowID,
            },
          ],
          blocksWithIDs: [
            {
              id: blockID,
              blockType: 'block-first',
            },
          ],
          title: 'test',
        },
        overrideAccess: true,
      })

      expect(doc.arrayWithIDs[0].id).toStrictEqual(arrayRowID)
      expect(doc.blocksWithIDs[0].id).toStrictEqual(blockID)
    })

    test('should overwrite supplied block and array row IDs on duplicate', async ({ nextbase }) => {
      const arrayRowID = '6764deb5201e9e36aeba3b6c'
      const blockID = '6764dec58c68f337a758180c'

      const doc = await nextbase.create({
        collection: postsSlug,
        data: {
          arrayWithIDs: [
            {
              id: arrayRowID,
            },
          ],
          blocksWithIDs: [
            {
              id: blockID,
              blockType: 'block-first',
            },
          ],
          title: 'test',
        },
        overrideAccess: true,
      })

      const duplicate = await nextbase.duplicate({
        id: doc.id,
        collection: postsSlug,
        overrideAccess: true,
      })

      expect(duplicate.arrayWithIDs[0].id).not.toStrictEqual(arrayRowID)
      expect(duplicate.blocksWithIDs[0].id).not.toStrictEqual(blockID)
    })

    test('should properly give the result with hasMany relationships with custom numeric IDs', async ({
      nextbase,
    }) => {
      await nextbase.create({
        collection: 'categories-custom-id',
        data: { id: 9999 },
        overrideAccess: true,
      })
      const res = await nextbase.create({
        collection: 'posts',
        data: { categoriesCustomID: [9999], title: 'post' },
        depth: 0,
        overrideAccess: true,
      })
      expect(res.categoriesCustomID[0]).toBe(9999)
      const resFind = await nextbase.findByID({
        id: res.id,
        collection: 'posts',
        depth: 0,
        overrideAccess: true,
      })
      expect(resFind.categoriesCustomID[0]).toBe(9999)
    })

    test.options.describe(
      'uuidv7',
      { db: (adapter) => adapter === 'postgres-uuidv7' || adapter === 'sqlite-uuidv7' },
      () => {
        const createdRows: { collection: string; id: number | string }[] = []

        const track = (collection: string, id: number | string) => {
          createdRows.push({ id, collection })
        }

        test.afterEach(async ({ nextbase }) => {
          for (const { id, collection } of [...createdRows].reverse()) {
            try {
              await nextbase.delete({
                id,
                collection: collection as
                  | typeof customIDsSlug
                  | typeof postsSlug
                  | typeof relationASlug
                  | typeof relationBSlug,
                overrideAccess: true,
              })
            } catch {
              // ignore: concurrent cleanup or FK already removed
            }
          }

          createdRows.length = 0
        })

        test('should generate valid UUID with version 7', async ({ nextbase }) => {
          const doc = await nextbase.create({
            collection: postsSlug,
            data: { title: 'uuidv7 test' },
            overrideAccess: true,
          })

          track(postsSlug, doc.id)

          expect(doc.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
          )

          expect(String(doc.id).charAt(14)).toBe('7')
        })

        test('should generate chronologically ordered IDs', async ({ nextbase }) => {
          const doc1 = await nextbase.create({
            collection: postsSlug,
            data: { title: 'uuidv7 first' },
            overrideAccess: true,
          })
          const doc2 = await nextbase.create({
            collection: postsSlug,
            data: { title: 'uuidv7 second' },
            overrideAccess: true,
          })

          track(postsSlug, doc1.id)
          track(postsSlug, doc2.id)

          expect(doc2.id > doc1.id).toBe(true)
        })

        test('should findByID with uuidv7', async ({ nextbase }) => {
          const created = await nextbase.create({
            collection: postsSlug,
            data: { title: 'uuidv7 findable' },
            overrideAccess: true,
          })

          track(postsSlug, created.id)

          const found = await nextbase.findByID({
            id: created.id,
            collection: postsSlug,
            overrideAccess: true,
          })

          expect(found.id).toBe(created.id)
          expect(found.title).toBe('uuidv7 findable')
        })

        test('should query with where clause on uuidv7 id', async ({ nextbase }) => {
          const created = await nextbase.create({
            collection: postsSlug,
            data: { title: 'uuidv7 queryable' },
            overrideAccess: true,
          })

          track(postsSlug, created.id)

          const result = await nextbase.find({
            collection: postsSlug,
            overrideAccess: true,
            where: { id: { equals: created.id } },
          })

          expect(result.docs).toHaveLength(1)
          expect(result.docs[0]!.id).toBe(created.id)
        })

        test('should handle relationships with uuidv7 IDs', async ({ nextbase }) => {
          const relA = await nextbase.create({
            collection: relationASlug,
            data: { title: 'uuidv7 rel A' },
            overrideAccess: true,
          })
          const relB = await nextbase.create({
            collection: relationBSlug,
            data: {
              relationship: relA.id,
              title: 'uuidv7 rel B',
            },
            overrideAccess: true,
          })

          track(relationBSlug, relB.id)
          track(relationASlug, relA.id)

          const found = await nextbase.findByID({
            id: relB.id,
            collection: relationBSlug,
            depth: 1,
            overrideAccess: true,
          })

          expect(found.relationship).toBeDefined()
        })

        test('should work with versions and uuidv7 adapter', async ({ nextbase }) => {
          const doc = await nextbase.create({
            collection: customIDsSlug,
            data: { title: 'v7 versioned' },
            overrideAccess: true,
          })

          track(customIDsSlug, doc.id)

          await nextbase.update({
            id: doc.id,
            collection: customIDsSlug,
            data: { title: 'v7 versioned updated' },
            overrideAccess: true,
          })

          const versions = await nextbase.findVersions({
            collection: customIDsSlug,
            overrideAccess: true,
            where: { parent: { equals: doc.id } },
          })

          expect(versions.totalDocs).toBeGreaterThanOrEqual(1)
        })

        test('defaultIDType should be text for uuidv7', ({ nextbase }) => {
          expect(nextbase.db.defaultIDType).toBe('text')
        })
      },
    )
  })

  test.describe('timestamps', () => {
    test('should have createdAt and updatedAt timestamps to the millisecond', async ({
      nextbase,
    }) => {
      const result = await nextbase.create({
        collection: postsSlug,
        data: {
          title: 'hello',
        },
        overrideAccess: true,
      })

      const createdAtDate = new Date(result.createdAt)

      expect(createdAtDate.getMilliseconds()).toBeDefined()

      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {},
      })
    })

    test('should allow createdAt to be set in create', async ({ nextbase }) => {
      const createdAt = new Date('2021-01-01T00:00:00.000Z').toISOString()
      const result = await nextbase.create({
        collection: postsSlug,
        data: {
          createdAt,
          title: 'hello',
        },
        overrideAccess: true,
      })

      const doc = await nextbase.findByID({
        id: result.id,
        collection: postsSlug,
        overrideAccess: true,
      })

      expect(result.createdAt).toStrictEqual(createdAt)
      expect(doc.createdAt).toStrictEqual(createdAt)

      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {},
      })
    })

    test('should allow updatedAt to be set in create', async ({ nextbase }) => {
      const updatedAt = new Date('2022-01-01T00:00:00.000Z').toISOString()
      const result = await nextbase.create({
        collection: postsSlug,
        data: {
          title: 'hello',
          updatedAt,
        },
        overrideAccess: true,
      })

      expect(result.updatedAt).toStrictEqual(updatedAt)

      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {},
      })
    })
    test('should allow createdAt to be set in update', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: postsSlug,
        data: {
          title: 'hello',
        },
        overrideAccess: true,
      })
      const createdAt = new Date('2021-01-01T00:00:00.000Z').toISOString()

      const result: any = await nextbase.db.updateOne({
        id: post.id,
        collection: postsSlug,
        data: {
          createdAt,
        },
      })

      const doc = await nextbase.findByID({
        id: result.id,
        collection: postsSlug,
        overrideAccess: true,
      })

      expect(doc.createdAt).toStrictEqual(createdAt)

      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {},
      })
    })

    test('should allow updatedAt to be set in update', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: postsSlug,
        data: {
          title: 'hello',
        },
        overrideAccess: true,
      })
      const updatedAt = new Date('2021-01-01T00:00:00.000Z').toISOString()

      const result: any = await nextbase.db.updateOne({
        id: post.id,
        collection: postsSlug,
        data: {
          updatedAt,
        },
      })

      const doc = await nextbase.findByID({
        id: result.id,
        collection: postsSlug,
        overrideAccess: true,
      })

      expect(doc.updatedAt).toStrictEqual(updatedAt)

      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {},
      })
    })

    test('ensure updatedAt is automatically set when using db.updateOne', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: postsSlug,
        data: {
          title: 'hello',
        },
        overrideAccess: true,
      })

      const result: any = await nextbase.db.updateOne({
        id: post.id,
        collection: postsSlug,
        data: {
          title: 'hello2',
        },
      })

      expect(result.updatedAt).not.toStrictEqual(post.updatedAt)

      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {},
      })
    })

    test('ensure updatedAt is not automatically set when using db.updateOne if it is explicitly set to `null`', async ({
      nextbase,
    }) => {
      const post = await nextbase.create({
        collection: postsSlug,
        data: {
          title: 'hello',
        },
        overrideAccess: true,
      })

      const result: any = await nextbase.db.updateOne({
        id: post.id,
        collection: postsSlug,
        data: {
          title: 'hello2',
          updatedAt: null,
        },
      })

      expect(result.updatedAt).toStrictEqual(post.updatedAt)

      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {},
      })
    })

    test.options.describe('conditional updateOne', { db: 'drizzle' }, () => {
      test('should allow exactly one concurrent compare-and-set winner', async ({ nextbase }) => {
        const post = await nextbase.create({
          collection: postsSlug,
          data: { title: 'pending' },
          overrideAccess: true,
        })

        const results = await Promise.all(
          Array.from({ length: 20 }, () =>
            nextbase.db.updateOne({
              collection: postsSlug,
              data: { title: 'processing' },
              options: { atomic: true },
              where: {
                and: [{ id: { equals: post.id } }, { title: { equals: 'pending' } }],
              },
            }),
          ),
        )

        expect(results.filter(Boolean)).toHaveLength(1)

        await nextbase.db.deleteMany({
          collection: postsSlug,
          where: { id: { equals: post.id } },
        })
      })
    })

    test('should allow createdAt to be set in updateVersion', async ({ nextbase }) => {
      const category = await nextbase.create({
        collection: 'categories',
        data: {
          title: 'hello',
        },
        overrideAccess: true,
      })
      await nextbase.update({
        id: category.id,
        collection: 'categories',
        data: {
          title: 'hello2',
        },
        overrideAccess: true,
      })
      const versions = await nextbase.findVersions({
        collection: 'categories',
        depth: 0,
        overrideAccess: true,
        sort: '-createdAt',
      })
      const createdAt = new Date('2021-01-01T00:00:00.000Z').toISOString()

      for (const version of versions.docs) {
        await nextbase.db.updateVersion({
          id: version.id,
          collection: 'categories',
          versionData: {
            ...version.version,
            createdAt,
          },
        })
      }

      const updatedVersions = await nextbase.findVersions({
        collection: 'categories',
        depth: 0,
        overrideAccess: true,
        sort: '-createdAt',
      })
      expect(updatedVersions.docs).toHaveLength(2)
      for (const version of updatedVersions.docs) {
        expect(version.createdAt).toStrictEqual(createdAt)
      }

      await nextbase.db.deleteMany({
        collection: 'categories',
        where: {},
      })
      await nextbase.db.deleteVersions({
        collection: 'categories',
        where: {},
      })
    })

    test('should allow updatedAt to be set in updateVersion', async ({ nextbase }) => {
      const category = await nextbase.create({
        collection: 'categories',
        data: {
          title: 'hello',
        },
        overrideAccess: true,
      })
      await nextbase.update({
        id: category.id,
        collection: 'categories',
        data: {
          title: 'hello2',
        },
        overrideAccess: true,
      })
      const versions = await nextbase.findVersions({
        collection: 'categories',
        depth: 0,
        overrideAccess: true,
        sort: '-createdAt',
      })
      const updatedAt = new Date('2021-01-01T00:00:00.000Z').toISOString()

      for (const version of versions.docs) {
        await nextbase.db.updateVersion({
          id: version.id,
          collection: 'categories',
          versionData: {
            ...version.version,
            updatedAt,
          },
        })
      }

      const updatedVersions = await nextbase.findVersions({
        collection: 'categories',
        depth: 0,
        overrideAccess: true,
        sort: '-updatedAt',
      })
      expect(updatedVersions.docs).toHaveLength(2)
      for (const version of updatedVersions.docs) {
        expect(version.updatedAt).toStrictEqual(updatedAt)
      }

      await nextbase.db.deleteMany({
        collection: 'categories',
        where: {},
      })
      await nextbase.db.deleteVersions({
        collection: 'categories',
        where: {},
      })
    })

    async function noTimestampsTestLocalAPI(nextbase: Nextbase) {
      const createdDoc: any = await nextbase.create({
        collection: 'noTimeStamps',
        data: {
          title: 'hello',
        },
        overrideAccess: true,
      })
      expect(createdDoc.createdAt).toBeUndefined()
      expect(createdDoc.updatedAt).toBeUndefined()

      const updated: any = await nextbase.update({
        id: createdDoc.id,
        collection: 'noTimeStamps',
        data: {
          title: 'updated',
        },
        overrideAccess: true,
      })
      expect(updated.createdAt).toBeUndefined()
      expect(updated.updatedAt).toBeUndefined()

      const date = new Date('2021-01-01T00:00:00.000Z').toISOString()
      const createdDocWithTimestamps: any = await nextbase.create({
        collection: 'noTimeStamps',
        data: {
          createdAt: date,
          title: 'hello',
          updatedAt: date,
        },
        overrideAccess: true,
      })
      expect(createdDocWithTimestamps.createdAt).toBeUndefined()
      expect(createdDocWithTimestamps.updatedAt).toBeUndefined()

      const updatedDocWithTimestamps: any = await nextbase.update({
        id: createdDocWithTimestamps.id,
        collection: 'noTimeStamps',
        data: {
          createdAt: date,
          title: 'updated',
          updatedAt: date,
        },
        overrideAccess: true,
      })
      expect(updatedDocWithTimestamps.createdAt).toBeUndefined()
      expect(updatedDocWithTimestamps.updatedAt).toBeUndefined()
    }

    async function noTimestampsTestDB(nextbase: Nextbase) {
      const createdDoc: any = await nextbase.db.create({
        collection: 'noTimeStamps',
        data: {
          title: 'hello',
        },
      })
      expect(createdDoc.createdAt).toBeUndefined()
      expect(createdDoc.updatedAt).toBeUndefined()

      const updated: any = await nextbase.db.updateOne({
        id: createdDoc.id,
        collection: 'noTimeStamps',
        data: {
          title: 'updated',
        },
      })
      expect(updated.createdAt).toBeUndefined()
      expect(updated.updatedAt).toBeUndefined()

      const date = new Date('2021-01-01T00:00:00.000Z').toISOString()
      const createdDocWithTimestamps: any = await nextbase.db.create({
        collection: 'noTimeStamps',
        data: {
          createdAt: date,
          title: 'hello',
          updatedAt: date,
        },
      })
      expect(createdDocWithTimestamps.createdAt).toBeUndefined()
      expect(createdDocWithTimestamps.updatedAt).toBeUndefined()

      const updatedDocWithTimestamps: any = await nextbase.db.updateOne({
        id: createdDocWithTimestamps.id,
        collection: 'noTimeStamps',
        data: {
          createdAt: date,
          title: 'updated',
          updatedAt: date,
        },
      })
      expect(updatedDocWithTimestamps.createdAt).toBeUndefined()
      expect(updatedDocWithTimestamps.updatedAt).toBeUndefined()
    }

    test('ensure timestamps are not created in update or create when timestamps are disabled', async ({
      nextbase,
    }) => {
      await noTimestampsTestLocalAPI(nextbase)
    })

    test('ensure timestamps are not created in db adapter update or create when timestamps are disabled', async ({
      nextbase,
    }) => {
      await noTimestampsTestDB(nextbase)
    })

    test.options(
      'ensure timestamps are not created in update or create when timestamps are disabled even with allowAdditionalKeys true',
      { db: 'mongo' },
      async ({ nextbase }) => {
        const originalAllowAdditionalKeys = nextbase.db.allowAdditionalKeys
        nextbase.db.allowAdditionalKeys = true
        await noTimestampsTestLocalAPI(nextbase)
        nextbase.db.allowAdditionalKeys = originalAllowAdditionalKeys
      },
    )

    test.options(
      'ensure timestamps are not created in db adapter update or create when timestamps are disabled even with allowAdditionalKeys true',
      { db: 'mongo' },
      async ({ nextbase }) => {
        const originalAllowAdditionalKeys = nextbase.db.allowAdditionalKeys
        nextbase.db.allowAdditionalKeys = true
        await noTimestampsTestDB(nextbase)

        nextbase.db.allowAdditionalKeys = originalAllowAdditionalKeys
      },
    )
  })

  test.describe('Data strictness', () => {
    test('should not save and leak password, confirm-password from Local API', async ({
      nextbase,
    }) => {
      const createdUser = await nextbase.create({
        collection: 'users',
        data: {
          password: 'some-password',
          // @ts-expect-error
          'confirm-password': 'some-password',
          email: 'user1@nextbasecms.com',
        },
        overrideAccess: true,
      })

      let keys = Object.keys(createdUser)

      expect(keys).not.toContain('password')
      expect(keys).not.toContain('confirm-password')

      const foundUser = await nextbase.findByID({
        id: createdUser.id,
        collection: 'users',
        overrideAccess: true,
      })

      keys = Object.keys(foundUser)

      expect(keys).not.toContain('password')
      expect(keys).not.toContain('confirm-password')
    })

    test('should not save and leak password, confirm-password from nextbase.db', async ({
      nextbase,
    }) => {
      const createdUser = await nextbase.db.create({
        collection: 'users',
        data: {
          'confirm-password': 'some-password',
          email: 'user2@nextbasecms.com',
          password: 'some-password',
        },
      })

      let keys = Object.keys(createdUser)

      expect(keys).not.toContain('password')
      expect(keys).not.toContain('confirm-password')

      const foundUser = await nextbase.db.findOne({
        collection: 'users',
        where: { id: createdUser.id },
      })

      keys = Object.keys(foundUser)
      expect(keys).not.toContain('password')
      expect(keys).not.toContain('confirm-password')
    })

    test.options(
      'should not return related documents used for sorting even with allowAdditionalKeys true',
      { db: 'mongo' },
      async ({ nextbase }) => {
        const simple = await nextbase.create({
          collection: 'simple',
          data: { text: 'sorted simple' },
          overrideAccess: true,
        })

        const category = await nextbase.create({
          collection: 'categories',
          data: { simple: simple.id, title: 'sorted category' },
          overrideAccess: true,
        })

        const post = await nextbase.create({
          collection: postsSlug,
          data: { category: category.id, title: 'sorted post' },
          overrideAccess: true,
        })

        const originalAllowAdditionalKeys = nextbase.db.allowAdditionalKeys

        nextbase.db.allowAdditionalKeys = true

        try {
          for (const sort of ['category.title', 'category.simple.text']) {
            const result = await nextbase.find({
              collection: postsSlug,
              depth: 0,
              overrideAccess: true,
              sort,
              where: { id: { equals: post.id } },
            })

            expect(result.docs).toHaveLength(1)
            expect(result.docs[0]).not.toHaveProperty('__category')
            expect(result.docs[0]).not.toHaveProperty('____category')
          }
        } finally {
          nextbase.db.allowAdditionalKeys = originalAllowAdditionalKeys
          await nextbase.delete({ id: post.id, collection: postsSlug, overrideAccess: true })
          await nextbase.delete({ id: category.id, collection: 'categories', overrideAccess: true })
          await nextbase.delete({ id: simple.id, collection: 'simple', overrideAccess: true })
        }
      },
    )
  })

  test('should query hasMany select field with contains operator', async ({ nextbase }) => {
    const { id } = await nextbase.create({
      collection: 'select-has-many',
      data: {
        roles: ['admin'],
      },
      overrideAccess: true,
    })

    const result = await nextbase.find({
      collection: 'select-has-many',
      overrideAccess: true,
      where: {
        roles: {
          contains: 'admin',
        },
      },
    })
    expect(result.docs).toHaveLength(1)

    expect(result.docs.some((doc) => doc.id === id)).toBe(true)

    await nextbase.delete({ id, collection: 'select-has-many', overrideAccess: true })
  })

  test('ensure querying hasMany select field with contains operator does not do partial matching', async ({
    nextbase,
  }) => {
    const { id } = await nextbase.create({
      collection: 'select-has-many',
      data: {
        food: ['bananabread'],
      },
      overrideAccess: true,
    })

    const result = await nextbase.find({
      collection: 'select-has-many',
      overrideAccess: true,
      where: {
        food: {
          contains: 'banana',
        },
      },
    })
    expect(result.docs).toHaveLength(0)

    await nextbase.delete({ id, collection: 'select-has-many', overrideAccess: true })
  })

  test.describe('allow ID on create', () => {
    test.beforeAll(({ nextbaseInstance: nextbase }) => {
      nextbase.db.allowIDOnCreate = true
      nextbase.config.db.allowIDOnCreate = true
    })

    test.afterAll(({ nextbaseInstance }) => {
      nextbaseInstance.db.allowIDOnCreate = false
      nextbaseInstance.config.db.allowIDOnCreate = false
    })

    test('local API - accepts ID on create', async ({ nextbase }) => {
      let id: any = null
      if (nextbase.db.name === 'mongoose') {
        id = new mongoose.Types.ObjectId().toHexString()
      } else if (nextbase.db.idType === 'uuid' || nextbase.db.idType === 'uuidv7') {
        id = randomUUID()
      } else {
        id = 9999
      }

      const post = await nextbase.create({
        collection: 'posts',
        data: { id, title: 'created' },
        overrideAccess: true,
      })

      expect(post.id).toBe(id)
    })

    test('rEST API - accepts ID on create', async ({ nextbase, restClient }) => {
      let id: any = null
      if (nextbase.db.name === 'mongoose') {
        id = new mongoose.Types.ObjectId().toHexString()
      } else if (nextbase.db.idType === 'uuid' || nextbase.db.idType === 'uuidv7') {
        id = randomUUID()
      } else {
        id = 99999
      }

      const response = await restClient.POST(`/posts`, {
        body: JSON.stringify({
          id,
          title: 'created',
        }),
      })

      const post = await response.json()

      expect(post.doc.id).toBe(id)
    })

    test('graphQL - accepts ID on create', async ({ nextbase, restClient }) => {
      let id: any = null
      if (nextbase.db.name === 'mongoose') {
        id = new mongoose.Types.ObjectId().toHexString()
      } else if (nextbase.db.idType === 'uuid' || nextbase.db.idType === 'uuidv7') {
        id = randomUUID()
      } else {
        id = 999999
      }

      const query = `mutation {
                createPost(data: {title: "created", id: ${typeof id === 'string' ? `"${id}"` : id}}) {
                id
                title
              }
            }`
      const res = await restClient
        .GRAPHQL_POST({ body: JSON.stringify({ query }) })
        .then((res) => res.json())

      const doc = res.data.createPost

      expect(doc).toMatchObject({ id, title: 'created' })
      expect(doc.id).toBe(id)
    })
  })

  test('should find distinct field values of the collection', async ({ nextbase }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    const titles = [
      'title-1',
      'title-2',
      'title-3',
      'title-4',
      'title-5',
      'title-6',
      'title-7',
      'title-8',
      'title-9',
    ].map((title) => ({ title }))

    for (const { title } of titles) {
      const docsCount = Math.random() > 0.5 ? 3 : Math.random() > 0.5 ? 2 : 1
      for (let i = 0; i < docsCount; i++) {
        await nextbase.create({ collection: 'posts', data: { title }, overrideAccess: true })
      }
    }

    const res = await nextbase.findDistinct({
      collection: 'posts',
      field: 'title',
      overrideAccess: true,
    })

    expect(res.values).toStrictEqual(titles)

    const resLimit = await nextbase.findDistinct({
      collection: 'posts',
      field: 'title',
      limit: 3,
      overrideAccess: true,
    })

    expect(resLimit.values).toStrictEqual(
      ['title-1', 'title-2', 'title-3'].map((title) => ({ title })),
    )
    // count is still 9
    expect(resLimit.totalDocs).toBe(9)

    const resDesc = await nextbase.findDistinct({
      collection: 'posts',
      field: 'title',
      overrideAccess: true,
      sort: '-title',
    })

    expect(resDesc.values).toStrictEqual(titles.toReversed())

    const resAscDefault = await nextbase.findDistinct({
      collection: 'posts',
      field: 'title',
      overrideAccess: true,
    })

    expect(resAscDefault.values).toStrictEqual(titles)
  })

  test('should sort find on a different field with findDistinct', async ({ nextbase }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    const titles: {
      title: string
    }[] = [
      'title-1',
      'title-2',
      'title-3',
      'title-4',
      'title-5',
      'title-6',
      'title-7',
      'title-8',
      'title-9',
    ].map((title) => ({ title }))

    const numbers = [42, 7, 3, 19, 73, 8, 100, 1, 56]

    const titlesSortedByNumber = titles.toSorted(
      (a, b) => numbers[titles.indexOf(a)]! - numbers[titles.indexOf(b)]!,
    )

    for (const entry of titles) {
      const docsCount = Math.random() > 0.5 ? 3 : Math.random() > 0.5 ? 2 : 1
      for (let i = 0; i < docsCount; i++) {
        await nextbase.create({
          collection: 'posts',
          data: {
            number: numbers[titles.indexOf(entry)]! + Math.random(),
            title: entry.title,
          },
          overrideAccess: true,
        })
      }
    }

    const resDesc = await nextbase.findDistinct({
      collection: 'posts',
      field: 'title',
      overrideAccess: true,
      sort: '-number',
    })

    const resAsc = await nextbase.findDistinct({
      collection: 'posts',
      field: 'title',
      overrideAccess: true,
      sort: 'number',
    })

    const reversed = titlesSortedByNumber.toReversed()

    expect(resAsc.values).toStrictEqual(titlesSortedByNumber)
    expect(resDesc.values).toStrictEqual(reversed)
  })

  test('should populate distinct relationships when depth>0', async ({ nextbase }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })

    const categories = ['category-1', 'category-2', 'category-3', 'category-4'].map((title) => ({
      title,
    }))

    const categoriesIDS: { category: string }[] = []

    for (const { title } of categories) {
      const doc = await nextbase.create({
        collection: 'categories',
        data: { title },
        overrideAccess: true,
      })
      categoriesIDS.push({ category: doc.id })
    }

    for (const { category } of categoriesIDS) {
      const docsCount = Math.random() > 0.5 ? 3 : Math.random() > 0.5 ? 2 : 1
      for (let i = 0; i < docsCount; i++) {
        await nextbase.create({
          collection: 'posts',
          data: { category, title: randomUUID() },
          overrideAccess: true,
        })
      }
    }

    const resultDepth0 = await nextbase.findDistinct({
      collection: 'posts',
      field: 'category',
      overrideAccess: true,
      sort: 'category.title',
    })
    expect(resultDepth0.values).toStrictEqual(categoriesIDS)
    const resultDepth1 = await nextbase.findDistinct({
      collection: 'posts',
      depth: 1,
      field: 'category',
      overrideAccess: true,
      sort: 'category.title',
    })

    for (let i = 0; i < resultDepth1.values.length; i++) {
      const fromRes = resultDepth1.values[i] as any
      const id = categoriesIDS[i].category as any
      const title = categories[i]?.title
      expect(fromRes.category.title).toBe(title)
      expect(fromRes.category.id).toBe(id)
    }
  })

  test('should populate distinct relationships of hasMany: true when depth>0', async ({
    nextbase,
  }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })

    const categories = ['category-1', 'category-2', 'category-3', 'category-4'].map((title) => ({
      title,
    }))

    const categoriesIDS: { categories: string }[] = []

    for (const { title } of categories) {
      const doc = await nextbase.create({
        collection: 'categories',
        data: { title },
        overrideAccess: true,
      })
      categoriesIDS.push({ categories: doc.id })
    }

    await nextbase.create({
      collection: 'posts',
      data: {
        categories: [categoriesIDS[0]?.categories, categoriesIDS[1]?.categories],
        title: '1',
      },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'posts',
      data: {
        categories: [
          categoriesIDS[0]?.categories,
          categoriesIDS[2]?.categories,
          categoriesIDS[3]?.categories,
        ],
        title: '2',
      },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'posts',
      data: {
        categories: [
          categoriesIDS[0]?.categories,
          categoriesIDS[3]?.categories,
          categoriesIDS[1]?.categories,
        ],
        title: '3',
      },
      overrideAccess: true,
    })

    const resultDepth0 = await nextbase.findDistinct({
      collection: 'posts',
      field: 'categories',
      overrideAccess: true,
      sort: 'categories.title',
    })
    expect(resultDepth0.values).toStrictEqual(categoriesIDS)
    const resultDepth1 = await nextbase.findDistinct({
      collection: 'posts',
      depth: 1,
      field: 'categories',
      overrideAccess: true,
      sort: 'categories.title',
    })

    for (let i = 0; i < resultDepth1.values.length; i++) {
      const fromRes = resultDepth1.values[i] as any
      const id = categoriesIDS[i].categories as any
      const title = categories[i]?.title
      expect(fromRes.categories.title).toBe(title)
      expect(fromRes.categories.id).toBe(id)
    }

    // Non-consistent sorting by ID
    if (process.env.NEXTBASE_DATABASE?.includes('uuid')) {
      return
    }

    const resultDepth1NoSort = await nextbase.findDistinct({
      collection: 'posts',
      depth: 1,
      field: 'categories',
      overrideAccess: true,
    })

    for (let i = 0; i < resultDepth1NoSort.values.length; i++) {
      const fromRes = resultDepth1NoSort.values[i] as any
      const id = categoriesIDS[i].categories as any
      const title = categories[i]?.title
      expect(fromRes.categories.title).toBe(title)
      expect(fromRes.categories.id).toBe(id)
    }
  })

  test('should populate distinct relationships of polymorphic when depth>0', async ({
    nextbase,
  }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })

    const category_1 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_1' },
      overrideAccess: true,
    })
    const category_2 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_2' },
      overrideAccess: true,
    })
    const category_3 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_3' },
      overrideAccess: true,
    })

    const post_1 = await nextbase.create({
      collection: 'posts',
      data: { categoryPoly: { relationTo: 'categories', value: category_1.id }, title: 'post_1' },
      overrideAccess: true,
    })
    const post_2 = await nextbase.create({
      collection: 'posts',
      data: { categoryPoly: { relationTo: 'categories', value: category_1.id }, title: 'post_2' },
      overrideAccess: true,
    })
    const post_3 = await nextbase.create({
      collection: 'posts',
      data: { categoryPoly: { relationTo: 'categories', value: category_2.id }, title: 'post_3' },
      overrideAccess: true,
    })
    const post_4 = await nextbase.create({
      collection: 'posts',
      data: { categoryPoly: { relationTo: 'categories', value: category_3.id }, title: 'post_4' },
      overrideAccess: true,
    })
    const post_5 = await nextbase.create({
      collection: 'posts',
      data: { categoryPoly: { relationTo: 'categories', value: category_3.id }, title: 'post_5' },
      overrideAccess: true,
    })

    const result = await nextbase.findDistinct({
      collection: 'posts',
      depth: 0,
      field: 'categoryPoly',
      overrideAccess: true,
    })

    expect(result.values).toHaveLength(3)
    expect(
      result.values.some(
        (v) =>
          v.categoryPoly?.relationTo === 'categories' && v.categoryPoly.value === category_1.id,
      ),
    ).toBe(true)
    expect(
      result.values.some(
        (v) =>
          v.categoryPoly?.relationTo === 'categories' && v.categoryPoly.value === category_2.id,
      ),
    ).toBe(true)
    expect(
      result.values.some(
        (v) =>
          v.categoryPoly?.relationTo === 'categories' && v.categoryPoly.value === category_3.id,
      ),
    ).toBe(true)
  })

  test('should populate distinct relationships of hasMany polymorphic when depth>0', async ({
    nextbase,
  }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })

    const category_1 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_1' },
      overrideAccess: true,
    })
    const category_2 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_2' },
      overrideAccess: true,
    })
    const category_3 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_3' },
      overrideAccess: true,
    })

    const post_1 = await nextbase.create({
      collection: 'posts',
      data: {
        categoryPolyMany: [{ relationTo: 'categories', value: category_1.id }],
        title: 'post_1',
      },
      overrideAccess: true,
    })
    const post_2 = await nextbase.create({
      collection: 'posts',
      data: {
        categoryPolyMany: [{ relationTo: 'categories', value: category_1.id }],
        title: 'post_2',
      },
      overrideAccess: true,
    })
    const post_3 = await nextbase.create({
      collection: 'posts',
      data: {
        categoryPolyMany: [{ relationTo: 'categories', value: category_2.id }],
        title: 'post_3',
      },
      overrideAccess: true,
    })
    const post_4 = await nextbase.create({
      collection: 'posts',
      data: {
        categoryPolyMany: [{ relationTo: 'categories', value: category_3.id }],
        title: 'post_4',
      },
      overrideAccess: true,
    })
    const post_5 = await nextbase.create({
      collection: 'posts',
      data: {
        categoryPolyMany: [{ relationTo: 'categories', value: category_3.id }],
        title: 'post_5',
      },
      overrideAccess: true,
    })

    const post_6 = await nextbase.create({
      collection: 'posts',
      data: {
        categoryPolyMany: null,
        title: 'post_6',
      },
      overrideAccess: true,
    })

    const result = await nextbase.findDistinct({
      collection: 'posts',
      depth: 0,
      field: 'categoryPolyMany',
      overrideAccess: true,
    })

    expect(result.values).toHaveLength(4)
    expect(
      result.values.some(
        (v) =>
          v.categoryPolyMany?.relationTo === 'categories' &&
          v.categoryPolyMany.value === category_1.id,
      ),
    ).toBe(true)
    expect(
      result.values.some(
        (v) =>
          v.categoryPolyMany?.relationTo === 'categories' &&
          v.categoryPolyMany.value === category_2.id,
      ),
    ).toBe(true)
    expect(
      result.values.some(
        (v) =>
          v.categoryPolyMany?.relationTo === 'categories' &&
          v.categoryPolyMany.value === category_3.id,
      ),
    ).toBe(true)
    expect(result.values.some((v) => v.categoryPolyMany === null)).toBe(true)
  })

  test('should find distinct values with field nested to a relationship', async ({ nextbase }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })

    const category_1 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_1' },
      overrideAccess: true,
    })
    const category_2 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_2' },
      overrideAccess: true,
    })
    const category_3 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_3' },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'posts',
      data: { category: category_1, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })

    const res = await nextbase.findDistinct({
      collection: 'posts',
      field: 'category.title',
      overrideAccess: true,
    })

    expect(res.values).toEqual([
      {
        'category.title': 'category_1',
      },
      {
        'category.title': 'category_2',
      },
      {
        'category.title': 'category_3',
      },
    ])
  })

  test('should find distinct values with virtual field linked to a relationship', async ({
    nextbase,
  }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })

    const category_1 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_1' },
      overrideAccess: true,
    })
    const category_2 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_2' },
      overrideAccess: true,
    })
    const category_3 = await nextbase.create({
      collection: 'categories',
      data: { title: 'category_3' },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'posts',
      data: { category: category_1, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })

    const res = await nextbase.findDistinct({
      collection: 'posts',
      field: 'categoryTitle',
      overrideAccess: true,
    })

    expect(res.values).toEqual([
      {
        categoryTitle: 'category_1',
      },
      {
        categoryTitle: 'category_2',
      },
      {
        categoryTitle: 'category_3',
      },
    ])
  })

  test('should find distinct values with field nested to a 2x relationship', async ({
    nextbase,
  }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'simple', overrideAccess: true, where: {} })

    const simple_1 = await nextbase.create({
      collection: 'simple',
      data: { text: 'simple_1' },
      overrideAccess: true,
    })
    const simple_2 = await nextbase.create({
      collection: 'simple',
      data: { text: 'simple_2' },
      overrideAccess: true,
    })
    const simple_3 = await nextbase.create({
      collection: 'simple',
      data: { text: 'simple_3' },
      overrideAccess: true,
    })

    const category_1 = await nextbase.create({
      collection: 'categories',
      data: { simple: simple_1, title: 'category_1' },
      overrideAccess: true,
    })
    const category_2 = await nextbase.create({
      collection: 'categories',
      data: { simple: simple_2, title: 'category_2' },
      overrideAccess: true,
    })
    const category_3 = await nextbase.create({
      collection: 'categories',
      data: { simple: simple_3, title: 'category_3' },
      overrideAccess: true,
    })
    const category_4 = await nextbase.create({
      collection: 'categories',
      data: { simple: simple_3, title: 'category_4' },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'posts',
      data: { category: category_1, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_4, title: 'post' },
      overrideAccess: true,
    })

    const res = await nextbase.findDistinct({
      collection: 'posts',
      field: 'category.simple.text',
      overrideAccess: true,
    })

    expect(res.values).toEqual([
      {
        'category.simple.text': 'simple_1',
      },
      {
        'category.simple.text': 'simple_2',
      },
      {
        'category.simple.text': 'simple_3',
      },
    ])
  })

  test('should find distinct values with virtual field linked to a 2x relationship', async ({
    nextbase,
  }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'simple', overrideAccess: true, where: {} })

    const simple_1 = await nextbase.create({
      collection: 'simple',
      data: { text: 'simple_1' },
      overrideAccess: true,
    })
    const simple_2 = await nextbase.create({
      collection: 'simple',
      data: { text: 'simple_2' },
      overrideAccess: true,
    })
    const simple_3 = await nextbase.create({
      collection: 'simple',
      data: { text: 'simple_3' },
      overrideAccess: true,
    })

    const category_1 = await nextbase.create({
      collection: 'categories',
      data: { simple: simple_1, title: 'category_1' },
      overrideAccess: true,
    })
    const category_2 = await nextbase.create({
      collection: 'categories',
      data: { simple: simple_2, title: 'category_2' },
      overrideAccess: true,
    })
    const category_3 = await nextbase.create({
      collection: 'categories',
      data: { simple: simple_3, title: 'category_3' },
      overrideAccess: true,
    })
    const category_4 = await nextbase.create({
      collection: 'categories',
      data: { simple: simple_3, title: 'category_4' },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'posts',
      data: { category: category_1, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_2, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_3, title: 'post' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category: category_4, title: 'post' },
      overrideAccess: true,
    })

    const res = await nextbase.findDistinct({
      collection: 'posts',
      field: 'categorySimpleText',
      overrideAccess: true,
    })

    expect(res.values).toEqual([
      {
        categorySimpleText: 'simple_1',
      },
      {
        categorySimpleText: 'simple_2',
      },
      {
        categorySimpleText: 'simple_3',
      },
    ])
  })

  test('should find distinct values when the virtual field is linked to ID', async ({
    nextbase,
  }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })
    const category = await nextbase.create({
      collection: 'categories',
      data: { title: 'category' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category, title: 'post' },
      overrideAccess: true,
    })
    const distinct = await nextbase.findDistinct({
      collection: 'posts',
      field: 'categoryID',
      overrideAccess: true,
    })
    expect(distinct.values).toStrictEqual([{ categoryID: category.id }])
  })

  test('should find distinct values by the explicit ID field path', async ({ nextbase }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })
    const category = await nextbase.create({
      collection: 'categories',
      data: { title: 'category' },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: 'posts',
      data: { category, title: 'post' },
      overrideAccess: true,
    })
    const distinct = await nextbase.findDistinct({
      collection: 'posts',
      field: 'category.id',
      overrideAccess: true,
    })
    expect(distinct.values).toStrictEqual([{ 'category.id': category.id }])
  })

  test.describe('relationship field pagination', () => {
    let createdCategoryIds: string[] = []
    let createdPostIds: string[] = []

    test.beforeEach(async ({ nextbase }) => {
      // Create 15 unique categories
      const categoryPromises = Array.from({ length: 15 }).map(async (_, i) => {
        const cat = await nextbase.create({
          collection: 'categories',
          data: { title: `DistinctTest-Cat-${i + 1}-${Date.now()}` },
          overrideAccess: true,
        })
        return cat.id
      })
      createdCategoryIds = await Promise.all(categoryPromises)

      // Create 15 posts, each with a unique category
      const postPromises = createdCategoryIds.map(async (categoryId, i) => {
        const post = await nextbase.create({
          collection: 'posts',
          data: {
            category: categoryId,
            title: `DistinctTest-Post-${i + 1}-${Date.now()}`,
          },
          overrideAccess: true,
        })
        return post.id
      })
      createdPostIds = await Promise.all(postPromises)
    })

    test.afterAll(async ({ nextbaseInstance }) => {
      // Clean up in order: posts first, then categories
      await Promise.all(
        createdPostIds.map((id) =>
          nextbaseInstance.delete({ id, collection: 'posts', overrideAccess: true }).catch(() => {}),
        ),
      )
      await Promise.all(
        createdCategoryIds.map((id) =>
          nextbaseInstance
            .delete({ id, collection: 'categories', overrideAccess: true })
            .catch(() => {}),
        ),
      )
    })

    test('should paginate distinct results for relationship field paths', async ({ nextbase }) => {
      // Test findDistinct with pagination on category.title path
      const page1 = await nextbase.findDistinct({
        collection: 'posts',
        field: 'category.title',
        limit: 10,
        overrideAccess: true,
        page: 1,
        where: {
          title: {
            contains: 'DistinctTest-Post',
          },
        },
      })

      expect(page1.totalDocs).toBe(15)
      expect(page1.totalPages).toBe(2)
      expect(page1.limit).toBe(10)
      expect(page1.page).toBe(1)
      expect(page1.hasNextPage).toBe(true)
      expect(page1.hasPrevPage).toBe(false)
      expect(page1.values).toHaveLength(10)

      const page2 = await nextbase.findDistinct({
        collection: 'posts',
        field: 'category.title',
        limit: 10,
        overrideAccess: true,
        page: 2,
        where: {
          title: {
            contains: 'DistinctTest-Post',
          },
        },
      })

      expect(page2.totalDocs).toBe(15)
      expect(page2.totalPages).toBe(2)
      expect(page2.page).toBe(2)
      expect(page2.hasNextPage).toBe(false)
      expect(page2.hasPrevPage).toBe(true)
      expect(page2.values).toHaveLength(5)

      // Verify no duplicate values between pages
      const page1Values = page1.values.map((v: any) => v['category.title'])
      const page2Values = page2.values.map((v: any) => v['category.title'])
      const intersection = page1Values.filter((v) => page2Values.includes(v))
      expect(intersection).toHaveLength(0)
    })
  })

  test('should return the correct number of docs per page when sorting on an array sub-field', async ({
    nextbase,
  }) => {
    const createdIds: string[] = []
    const TOTAL = 10
    const ITEMS_PER_DOC = 3
    const LIMIT = 5

    const testPrefix = `SortArraySubField-${Date.now()}`

    // Each post has ITEMS_PER_DOC array items with distinct text values so the JOIN
    // produces TOTAL * ITEMS_PER_DOC rows — enough to expose the LIMIT-before-dedup bug.
    for (let i = 0; i < TOTAL; i++) {
      const doc = await nextbase.create({
        collection: postsSlug,
        data: {
          arrayWithIDs: Array.from({ length: ITEMS_PER_DOC }, (_, j) => ({
            text: `${testPrefix}-doc${String(i).padStart(2, '0')}-item${j}`,
          })),
          title: `${testPrefix}-${i}`,
        },
        overrideAccess: true,
      })

      createdIds.push(String(doc.id))
    }

    const page1 = await nextbase.find({
      collection: postsSlug,
      limit: LIMIT,
      overrideAccess: true,
      page: 1,
      sort: 'arrayWithIDs.text',
      where: { title: { contains: testPrefix } },
    })

    const page2 = await nextbase.find({
      collection: postsSlug,
      limit: LIMIT,
      overrideAccess: true,
      page: 2,
      sort: 'arrayWithIDs.text',
      where: { title: { contains: testPrefix } },
    })

    expect(page1.totalDocs).toBe(TOTAL)
    expect(page1.totalPages).toBe(TOTAL / LIMIT)
    expect(page1.docs).toHaveLength(LIMIT)
    expect(page2.docs).toHaveLength(LIMIT)

    // No document should appear in both pages
    const page1Ids = new Set(page1.docs.map((d) => d.id))
    const duplicates = page2.docs.filter((d) => page1Ids.has(d.id))
    expect(duplicates).toHaveLength(0)

    // Verify sort order: each doc's minimum array text is `${testPrefix}-docXX-item0`,
    // so ascending sort should place doc-00 first and doc-09 last.
    // Collect all docs across pages and verify they are in non-decreasing text order.
    const allDocs = [...page1.docs, ...page2.docs]
    const minTexts = allDocs.map((d) => {
      const texts = (d.arrayWithIDs ?? []).map((item) => item.text).filter(Boolean)
      return texts.length > 0 ? texts.sort()[0] : ''
    })

    for (let i = 1; i < minTexts.length; i++) {
      expect(minTexts[i - 1]! <= minTexts[i]!).toBe(true)
    }

    // Page 1 docs should all have smaller sort keys than page 2 docs
    const page1MaxText = minTexts.slice(0, LIMIT).at(-1)!
    const page2MinText = minTexts.slice(LIMIT)[0]!
    expect(page1MaxText <= page2MinText).toBe(true)

    await nextbase.delete({
      collection: postsSlug,
      overrideAccess: true,
      where: { id: { in: createdIds } },
    })
  })

  test.describe('Compound Indexes', () => {
    test.beforeEach(async ({ nextbase }) => {
      await nextbase.delete({ collection: 'compound-indexes', overrideAccess: true, where: {} })
    })

    test('top level: should throw a unique error', async ({ nextbase }) => {
      await nextbase.create({
        collection: 'compound-indexes',
        data: { one: '1', three: randomUUID(), two: '2' },
        overrideAccess: true,
      })

      // does not fail
      await nextbase.create({
        collection: 'compound-indexes',
        data: { one: '1', three: randomUUID(), two: '3' },
        overrideAccess: true,
      })
      // does not fail
      await nextbase.create({
        collection: 'compound-indexes',
        data: { one: '-1', three: randomUUID(), two: '2' },
        overrideAccess: true,
      })

      // fails
      await expect(
        nextbase.create({
          collection: 'compound-indexes',
          data: { one: '1', three: randomUUID(), two: '2' },
          overrideAccess: true,
        }),
      ).rejects.toBeTruthy()
    })

    test('combine group and top level: should throw a unique error', async ({ nextbase }) => {
      await nextbase.create({
        collection: 'compound-indexes',
        data: {
          group: { four: '4' },
          one: randomUUID(),
          three: '3',
        },
        overrideAccess: true,
      })

      // does not fail
      await nextbase.create({
        collection: 'compound-indexes',
        data: { group: { four: '5' }, one: randomUUID(), three: '3' },
        overrideAccess: true,
      })
      // does not fail
      await nextbase.create({
        collection: 'compound-indexes',
        data: { group: { four: '4' }, one: randomUUID(), three: '4' },
        overrideAccess: true,
      })

      // fails
      await expect(
        nextbase.create({
          collection: 'compound-indexes',
          data: { group: { four: '4' }, one: randomUUID(), three: '3' },
          overrideAccess: true,
        }),
      ).rejects.toBeTruthy()
    })
  })

  test.describe('migrations', () => {
    let ranFreshTest = false

    test.beforeEach(async ({ nextbase }) => {
      if (
        process.env.NEXTBASE_DROP_DATABASE === 'true' &&
        'drizzle' in nextbase.db &&
        !ranFreshTest
      ) {
        const db = nextbase.db as unknown as PostgresAdapter
        await db.dropDatabase({ adapter: db })
      }
      removeFiles(path.join(dirname, './migrations'))

      await nextbase.db.createMigration({
        forceAcceptWarning: true,
        migrationName: 'test',
        nextbase,
      })
    })

    test('should run migrate:create', ({ nextbase }) => {
      // read files names in migrationsDir
      const migrationFile = path.normalize(fs.readdirSync(nextbase.db.migrationDir)[0])
      expect(migrationFile).toContain('_test')
    })

    test('should create index.ts file in the migrations directory with file imports', ({
      nextbase,
    }) => {
      const indexFile = path.join(nextbase.db.migrationDir, 'index.ts')
      const indexFileContent = fs.readFileSync(indexFile, 'utf8')
      expect(indexFileContent).toContain("_test from './")
    })

    test('should run migrate', async ({ nextbase }) => {
      await nextbase.db.migrate()
      const { docs } = await nextbase.find({
        collection: 'nextbase-migrations',
        overrideAccess: true,
      })
      const migration = docs[0]
      expect(migration?.name).toContain('_test')
      expect(migration?.batch).toStrictEqual(1)
    })

    test('should run migrate:status', async ({ nextbase }) => {
      let error
      try {
        await nextbase.db.migrateStatus()
      } catch (e) {
        error = e
      }
      expect(error).toBeUndefined()
    })

    test('should run migrate:fresh', async ({ nextbase }) => {
      await nextbase.db.migrateFresh({ forceAcceptWarning: true })
      const { docs } = await nextbase.find({
        collection: 'nextbase-migrations',
        overrideAccess: true,
      })
      const migration = docs[0]
      expect(migration.name).toContain('_test')
      expect(migration.batch).toStrictEqual(1)
      ranFreshTest = true
    })

    // known drizzle issue: https://example.invalid/nextbase/issues/4597
    test.options('should run migrate:down', { db: 'mongo' }, async ({ nextbase }) => {
      // migrate existing if there any
      await nextbase.db.migrate()

      await nextbase.db.createMigration({
        forceAcceptWarning: true,
        migrationName: 'migration_to_down',
        nextbase,
      })

      // migrate current to test
      await nextbase.db.migrate()

      const { docs } = await nextbase.find({
        collection: 'nextbase-migrations',
        overrideAccess: true,
      })
      expect(docs.some((doc) => doc.name.includes('migration_to_down'))).toBeTruthy()

      let error
      try {
        await nextbase.db.migrateDown()
      } catch (e) {
        error = e
      }

      const migrations = await nextbase.find({
        collection: 'nextbase-migrations',
        overrideAccess: true,
      })

      expect(error).toBeUndefined()
      expect(migrations.docs.some((doc) => doc.name.includes('migration_to_down'))).toBeFalsy()

      await nextbase.delete({ collection: 'nextbase-migrations', overrideAccess: true, where: {} })
    })

    // known drizzle issue: https://example.invalid/nextbase/issues/4597
    test.options('should run migrate:refresh', { db: 'mongo' }, async ({ nextbase }) => {
      let error
      try {
        await nextbase.db.migrateRefresh()
      } catch (e) {
        error = e
      }

      const migrations = await nextbase.find({
        collection: 'nextbase-migrations',
        overrideAccess: true,
      })

      expect(error).toBeUndefined()
      expect(migrations.docs).toHaveLength(1)
    })
  })

  // known drizzle issue: https://example.invalid/nextbase/issues/4597
  test.options('should run migrate:reset', { db: 'mongo' }, async ({ nextbase }) => {
    let error
    try {
      await nextbase.db.migrateReset()
    } catch (e) {
      error = e
    }

    const migrations = await nextbase.find({
      collection: 'nextbase-migrations',
      overrideAccess: true,
    })

    expect(error).toBeUndefined()
    expect(migrations.docs).toHaveLength(0)
  })

  test.describe('predefined migrations', () => {
    test('mongoose - should execute migrateVersionsV1_V2', async ({ nextbase }) => {
      if (nextbase.db.name !== 'mongoose') {
        return
      }

      const req = { nextbase } as NextbaseRequest

      let hasErr = false

      await initTransaction(req)
      await migrateVersionsV1_V2({ req }).catch(async (err) => {
        nextbase.logger.error(err)
        hasErr = true
        await killTransaction(req)
      })
      await commitTransaction(req)

      expect(hasErr).toBeFalsy()
    })

    test('mongoose - should execute migrateRelationshipsV2_V3', async ({ nextbase }) => {
      if (nextbase.db.name !== 'mongoose') {
        return
      }

      const req = { nextbase } as NextbaseRequest

      let hasErr = false

      const docs_before = Array.from({ length: 174 }, () => ({
        relationship: new Types.ObjectId().toHexString(),
        relationship_2: {
          relationTo: 'default-values',
          value: new Types.ObjectId().toHexString(),
        },
      }))

      const inserted = await nextbase.db.collections['relationships-migration'].insertMany(
        docs_before,
        {
          lean: true,
        },
      )

      const versions_before = await nextbase.db.versions['relationships-migration'].insertMany(
        docs_before.map((doc, i) => ({
          parent: inserted[i]._id.toHexString(),
          version: doc,
        })),
        {
          lean: true,
        },
      )

      expect(inserted.every((doc) => typeof doc.relationship === 'string')).toBeTruthy()

      await initTransaction(req)
      await migrateRelationshipsV2_V3({ batchSize: 66, req }).catch(async (err) => {
        await killTransaction(req)
        nextbase.logger.error(err)
        hasErr = true
      })
      await commitTransaction(req)

      expect(hasErr).toBeFalsy()

      const docs = await nextbase.db.collections['relationships-migration'].find(
        {},
        {},
        { lean: true },
      )

      docs.forEach((doc, i) => {
        expect(doc.relationship).toBeInstanceOf(Types.ObjectId)
        expect(doc.relationship.toHexString()).toBe(docs_before[i].relationship)

        expect(doc.relationship_2.value).toBeInstanceOf(Types.ObjectId)
        expect(doc.relationship_2.value.toHexString()).toBe(docs_before[i].relationship_2.value)
      })

      const versions = await nextbase.db.versions['relationships-migration'].find(
        {},
        {},
        { lean: true },
      )

      versions.forEach((doc, i) => {
        expect(doc.parent).toBeInstanceOf(Types.ObjectId)
        expect(doc.parent.toHexString()).toBe(versions_before[i].parent)

        expect(doc.version.relationship).toBeInstanceOf(Types.ObjectId)
        expect(doc.version.relationship.toHexString()).toBe(versions_before[i].version.relationship)

        expect(doc.version.relationship_2.value).toBeInstanceOf(Types.ObjectId)
        expect(doc.version.relationship_2.value.toHexString()).toBe(
          versions_before[i].version.relationship_2.value,
        )
      })

      await nextbase.db.collections['relationships-migration'].deleteMany({})
      await nextbase.db.versions['relationships-migration'].deleteMany({})
    })
  })

  test.describe('schema', () => {
    test('should use custom dbNames', ({ nextbase }) => {
      expect(nextbase.db).toBeDefined()

      if (nextbase.db.name === 'mongoose') {
        // @ts-expect-error
        const db: MongooseAdapter = nextbase.db

        expect(db.collections['custom-schema'].modelName).toStrictEqual('customs')
        expect(db.versions['custom-schema'].modelName).toStrictEqual('_customs_versions')
        expect(db.versions.global.modelName).toStrictEqual('_customGlobal_versions')
      } else {
        // @ts-expect-error
        const db: PostgresAdapter = nextbase.db

        // collection
        expect(db.tables.customs).toBeDefined()

        // collection versions
        expect(db.tables._customs_v).toBeDefined()

        // collection relationships
        expect(db.tables.customs_rels).toBeDefined()

        // collection localized
        expect(db.tables.customs_locales).toBeDefined()

        // global
        expect(db.tables.customGlobal).toBeDefined()
        expect(db.tables._customGlobal_v).toBeDefined()

        // select
        expect(db.tables.customs_customSelect).toBeDefined()

        // array
        expect(db.tables.customArrays).toBeDefined()

        // array localized
        expect(db.tables.customArrays_locales).toBeDefined()

        // blocks
        expect(db.tables.customBlocks).toBeDefined()

        // localized blocks
        expect(db.tables.customBlocks_locales).toBeDefined()

        // enum names
        if (db.enums) {
          expect(db.enums.selectEnum).toBeDefined()
          expect(db.enums.radioEnum).toBeDefined()
        }
      }
    })

    test('should create and read doc with custom db names', async ({ nextbase }) => {
      const relationA = await nextbase.create({
        collection: 'relation-a',
        data: {
          title: 'hello',
        },
        overrideAccess: true,
      })

      const { id } = await nextbase.create({
        collection: 'custom-schema',
        data: {
          array: [
            {
              localizedText: 'goodbye',
              text: 'hello',
            },
          ],
          blocks: [
            {
              blockType: 'block-second',
              localizedText: 'goodbye',
              text: 'hello',
            },
          ],
          localizedText: 'hello',
          radio: 'a',
          relationship: [relationA.id],
          select: ['a', 'b'],
          text: 'test',
        },
        overrideAccess: true,
      })

      const doc = await nextbase.findByID({
        id,
        collection: 'custom-schema',
        overrideAccess: true,
      })

      expect(doc.relationship[0].title).toStrictEqual(relationA.title)
      expect(doc.text).toStrictEqual('test')
      expect(doc.localizedText).toStrictEqual('hello')
      expect(doc.select).toHaveLength(2)
      expect(doc.radio).toStrictEqual('a')
      expect(doc.array[0].text).toStrictEqual('hello')
      expect(doc.array[0].localizedText).toStrictEqual('goodbye')
      expect(doc.blocks[0].text).toStrictEqual('hello')
      expect(doc.blocks[0].localizedText).toStrictEqual('goodbye')
    })

    test('should preserve omitted arrays when updating a hasMany relationship', async ({
      nextbase,
    }) => {
      const relation = await nextbase.create({
        collection: relationASlug,
        data: { title: 'Related document' },
        overrideAccess: true,
      })
      const doc = await nextbase.create({
        collection: customSchemaSlug,
        data: { array: [{ text: 'array row' }] },
        overrideAccess: true,
      })

      await nextbase.db.updateOne({
        id: doc.id,
        collection: customSchemaSlug,
        data: { relationship: [relation.id] },
        returning: false,
        select: {},
      })

      const updated = await nextbase.findByID({
        id: doc.id,
        collection: customSchemaSlug,
        depth: 0,
        overrideAccess: true,
      })

      expect(updated.array).toStrictEqual(doc.array)
      expect(updated.relationship).toStrictEqual([relation.id])

      await nextbase.delete({
        id: doc.id,
        collection: customSchemaSlug,
        overrideAccess: true,
      })
      await nextbase.delete({
        id: relation.id,
        collection: relationASlug,
        overrideAccess: true,
      })
    })

    test('should preserve omitted hasMany selects when updating an array with db.updateOne', async ({
      nextbase,
    }) => {
      const doc = await nextbase.create({
        collection: customSchemaSlug,
        data: {
          array: [{ text: 'array row' }],
          select: ['a', 'b'],
        },
        overrideAccess: true,
      })

      await nextbase.db.updateOne({
        id: doc.id,
        collection: customSchemaSlug,
        data: {
          array: [],
        },
      })

      const updated = await nextbase.findByID({
        id: doc.id,
        collection: customSchemaSlug,
        overrideAccess: true,
      })

      expect(updated.array).toHaveLength(0)
      expect(updated.select).toStrictEqual(['a', 'b'])

      await nextbase.delete({
        id: doc.id,
        collection: customSchemaSlug,
        overrideAccess: true,
      })
    })

    test('should clear hasMany selects when provided as an empty array to db.updateOne', async ({
      nextbase,
    }) => {
      const doc = await nextbase.create({
        collection: customSchemaSlug,
        data: {
          select: ['a', 'b'],
        },
        overrideAccess: true,
      })

      await nextbase.db.updateOne({
        id: doc.id,
        collection: customSchemaSlug,
        data: {
          select: [],
        },
      })

      const updated = await nextbase.findByID({
        id: doc.id,
        collection: customSchemaSlug,
        overrideAccess: true,
      })

      expect(updated.select).toHaveLength(0)

      await nextbase.delete({
        id: doc.id,
        collection: customSchemaSlug,
        overrideAccess: true,
      })
    })

    test.describe('global version restores', () => {
      const options = { slug: customGlobalSlug, overrideAccess: true } as const

      test.afterEach(async ({ nextbase }) => {
        await nextbase.db.deleteVersions({ globalSlug: customGlobalSlug, where: {} })
      })

      async function getLatestVersionID({ nextbase }: { nextbase: Nextbase }) {
        const {
          docs: [version],
        } = await nextbase.findGlobalVersions(options)

        assert(version)
        return version.id
      }

      test('should remove selections added after a global version was saved', async ({
        nextbase,
      }) => {
        await nextbase.updateGlobal({ ...options, data: { choices: [] }, locale: 'en' })

        const id = await getLatestVersionID({ nextbase })
        const changed = await nextbase.updateGlobal({
          ...options,
          data: { choices: ['b'] },
          locale: 'es',
        })

        expect(changed.choices).toEqual(['b'])
        await nextbase.restoreGlobalVersion({ ...options, id })

        const restored = await nextbase.findGlobal({
          ...options,
          fallbackLocale: false,
          locale: 'es',
        })

        expect(restored.choices ?? []).toEqual([])
      })

      test('should remove later blocks when restoring an empty global layout', async ({
        nextbase,
      }) => {
        await nextbase.updateGlobal({ ...options, data: { choices: ['a'], layout: [] } })

        const id = await getLatestVersionID({ nextbase })
        const changed = await nextbase.updateGlobal({
          ...options,
          data: { layout: [{ blockType: 'block-first', text: 'Added later' }] },
        })

        expect(changed.layout).toHaveLength(1)
        await nextbase.restoreGlobalVersion({ ...options, id })

        const restored = await nextbase.findGlobal(options)

        expect(restored.layout).toEqual([])
      })
    })

    test.describe('partial localized updates', () => {
      const documentIDs: (number | string)[] = []
      const relationIDs: (number | string)[] = []
      let english: DataFromCollectionSlug<typeof relationASlug>['id']
      let spanish: DataFromCollectionSlug<typeof relationASlug>['id']
      let id: number | string

      async function createDocument({ nextbase }: { nextbase: Nextbase }) {
        const document = await nextbase.db.create({
          collection: customSchemaSlug,
          data: {
            blocks: [{ id: '000000000000000000000001', blockType: 'block-second', text: 'Keep' }],
            localizedNumbers: { en: [1], es: [2] },
            localizedRelationship: { en: [english], es: [spanish] },
            localizedSelect: { en: ['a'], es: ['b'] },
            localizedTexts: { en: ['English'], es: ['Spanish'] },
            metadata: {
              en: { related: [english], tags: ['a'] },
              es: { related: [spanish], tags: ['b'] },
            },
            select: ['a', 'b'],
          },
        })

        documentIDs.push(document.id)
        return document.id
      }

      test.beforeEach(async ({ nextbase }) => {
        const first = await nextbase.create({
          collection: relationASlug,
          overrideAccess: true,
          data: { title: 'English' },
        })

        english = first.id
        relationIDs.push(english)

        const second = await nextbase.create({
          collection: relationASlug,
          overrideAccess: true,
          data: { title: 'Spanish' },
        })

        spanish = second.id
        relationIDs.push(spanish)
        id = await createDocument({ nextbase })
      })

      test.afterEach(async ({ nextbase }) => {
        await nextbase.db.deleteVersions({
          collection: customSchemaSlug,
          where: { parent: { in: documentIDs } },
        })
        await nextbase.db.deleteMany({
          collection: customSchemaSlug,
          where: { id: { in: documentIDs } },
        })
        await nextbase.db.deleteMany({
          collection: relationASlug,
          where: { id: { in: relationIDs } },
        })
        documentIDs.length = 0
        relationIDs.length = 0
      })

      async function updateAndRead({
        data,
        nextbase,
      }: {
        data: Record<string, unknown>
        nextbase: Nextbase
      }) {
        await nextbase.db.updateOne({ id, collection: customSchemaSlug, data, returning: false })

        const stored = await nextbase.db.findOne<Record<string, unknown> & TypeWithID>({
          collection: customSchemaSlug,
          where: { id: { equals: id } },
        })

        assert(stored)
        return stored
      }

      test('should remove locales added after a collection version was saved', async ({
        nextbase,
      }) => {
        const options = { collection: customSchemaSlug, depth: 0, overrideAccess: true } as const
        const original = await nextbase.create({
          ...options,
          data: {
            localizedNumbers: [1],
            localizedRelationship: [english],
            localizedSelect: ['a'],
            localizedTexts: ['English'],
          },
          locale: 'en',
        })

        documentIDs.push(original.id)
        const read = () => nextbase.findByID({ ...options, id: original.id, locale: 'all' })
        const snapshot = await read()

        const {
          docs: [version],
        } = await nextbase.findVersions({
          ...options,
          where: { parent: { equals: original.id } },
        })

        assert(version)
        const changed = await nextbase.update({
          ...options,
          id: original.id,
          data: {
            localizedNumbers: [2],
            localizedRelationship: [spanish],
            localizedSelect: ['b'],
            localizedTexts: ['Spanish'],
          },
          locale: 'es',
        })

        expect(changed).toMatchObject({
          localizedNumbers: [2],
          localizedRelationship: [spanish],
          localizedSelect: ['b'],
          localizedTexts: ['Spanish'],
        })
        await nextbase.restoreVersion({ ...options, id: version.id })

        const restored = await read()

        expect(restored.localizedNumbers).toEqual(snapshot.localizedNumbers)
        expect(restored.localizedRelationship).toEqual(snapshot.localizedRelationship)
        expect(restored.localizedSelect).toEqual(snapshot.localizedSelect)
        expect(restored.localizedTexts).toEqual(snapshot.localizedTexts)
      })

      test.options(
        'should clear large locale maps within D1 query limits',
        { db: (adapter) => adapter === 'd1' },
        async ({ nextbase }) => {
          // Exercise a 100-locale adapter write without expanding the entire suite's locale config.
          const clears = Object.fromEntries(Array.from({ length: 99 }, (_, i) => [`extra${i}`, []]))
          clears.en = []
          const updated = await updateAndRead({
            nextbase,
            data: {
              localizedNumbers: clears,
              localizedRelationship: clears,
              localizedSelect: clears,
              localizedTexts: clears,
            },
          })

          expect(updated.localizedNumbers).toEqual({ es: [2] })
          expect(updated.localizedRelationship).toEqual({ es: [spanish] })
          expect(updated.localizedSelect).toEqual({ es: ['b'] })
          expect(updated.localizedTexts).toEqual({ es: ['Spanish'] })
        },
      )

      test('should leave omitted fields intact when clearing a non-localized select with null', async ({
        nextbase,
      }) => {
        const updated = await updateAndRead({ nextbase, data: { select: null } })

        expect(updated.select ?? []).toEqual([])
        expect(updated.blocks).toMatchObject([{ blockType: 'block-second', text: 'Keep' }])
        expect(updated.localizedNumbers).toMatchObject({ en: [1], es: [2] })
        expect(updated.localizedRelationship).toMatchObject({ en: [english], es: [spanish] })
        expect(updated.localizedSelect).toMatchObject({ en: ['a'], es: ['b'] })
        expect(updated.localizedTexts).toMatchObject({ en: ['English'], es: ['Spanish'] })
      })

      test.for([{ value: null }, { value: [] }])(
        'should preserve Spanish lists when clearing English lists with $value through the Local API',
        async ({ value }, { nextbase }) => {
          await nextbase.update({
            id,
            collection: customSchemaSlug,
            data: {
              localizedNumbers: value,
              localizedRelationship: value,
              localizedSelect: value,
              localizedTexts: value,
              metadata: { related: value, tags: value },
            },
            locale: 'en',
            overrideAccess: true,
          })

          const read = ({ locale }: { locale: 'en' | 'es' }) =>
            nextbase.findByID({
              id,
              collection: customSchemaSlug,
              depth: 0,
              fallbackLocale: false,
              locale,
              overrideAccess: true,
            })

          const cleared = await read({ locale: 'en' })

          expect(cleared.localizedNumbers ?? []).toEqual([])
          expect(cleared.localizedRelationship ?? []).toEqual([])
          expect(cleared.localizedSelect ?? []).toEqual([])
          expect(cleared.localizedTexts ?? []).toEqual([])
          expect(cleared.metadata?.related ?? []).toEqual([])
          expect(cleared.metadata?.tags ?? []).toEqual([])
          expect(await read({ locale: 'es' })).toMatchObject({
            localizedNumbers: [2],
            localizedRelationship: [spanish],
            localizedSelect: ['b'],
            localizedTexts: ['Spanish'],
            metadata: { related: [spanish], tags: ['b'] },
          })
        },
      )

      test('should preserve the other locale when pushing and removing a relationship', async ({
        nextbase,
      }) => {
        const pushed = await updateAndRead({
          nextbase,
          data: { localizedRelationship: { en: { $push: spanish } } },
        })

        expect(pushed.localizedRelationship).toMatchObject({
          en: [english, spanish],
          es: [spanish],
        })

        const removed = await updateAndRead({
          nextbase,
          data: { localizedRelationship: { en: { $remove: spanish } } },
        })

        expect(removed.localizedRelationship).toMatchObject({ en: [english], es: [spanish] })
      })

      // Drizzle patches the supplied locales in child tables. MongoDB replaces the entire map.
      test.options.describe('partial locale maps in db.updateOne', { db: 'drizzle' }, () => {
        test('should replace only the supplied locales and paths on the selected parent', async ({
          nextbase,
        }) => {
          const otherID = await createDocument({ nextbase })
          const other = {
            collection: customSchemaSlug,
            where: { id: { equals: otherID } },
          } as const
          const original = await nextbase.db.findOne(other)

          const updated = await updateAndRead({
            nextbase,
            data: {
              localizedNumbers: { en: [3] },
              localizedRelationship: { en: [] },
              localizedSelect: { en: ['c'] },
              localizedTexts: { en: ['Updated'] },
              metadata: { es: { related: [english] } },
            },
          })

          expect(updated.localizedRelationship).toEqual({ es: [spanish] })
          expect(updated.localizedTexts).toEqual({ en: ['Updated'], es: ['Spanish'] })
          expect(updated.localizedNumbers).toEqual({ en: [3], es: [2] })
          expect(updated.localizedSelect).toEqual({ en: ['c'], es: ['b'] })
          expect(updated.metadata).toMatchObject({
            en: { related: [english], tags: ['a'] },
            es: { related: [english], tags: ['b'] },
          })
          expect(await nextbase.db.findOne(other)).toEqual(original)
        })

        test.for([{ value: null }, { value: [] }])(
          'should clear only the supplied locale with $value',
          async ({ value }, { nextbase }) => {
            const updated = await updateAndRead({
              nextbase,
              data: {
                localizedNumbers: { en: value },
                localizedRelationship: { en: value },
                localizedSelect: { en: value },
                localizedTexts: { en: value },
                metadata: { en: { related: value, tags: value } },
              },
            })

            expect(updated.localizedNumbers).toEqual({ es: [2] })
            expect(updated.localizedRelationship).toEqual({ es: [spanish] })
            expect(updated.localizedSelect).toEqual({ es: ['b'] })
            expect(updated.localizedTexts).toEqual({ es: ['Spanish'] })
            expect(updated.metadata).toMatchObject({
              en: { related: [], tags: [] },
              es: { related: [spanish], tags: ['b'] },
            })
          },
        )

        test('should ignore undefined locale values', async ({ nextbase }) => {
          const updated = await updateAndRead({
            nextbase,
            data: {
              localizedNumbers: { en: undefined },
              localizedRelationship: { en: undefined },
              localizedSelect: { en: undefined },
              localizedTexts: { en: undefined },
            },
          })

          expect(updated.localizedNumbers).toMatchObject({ en: [1], es: [2] })
          expect(updated.localizedRelationship).toMatchObject({ en: [english], es: [spanish] })
          expect(updated.localizedSelect).toMatchObject({ en: ['a'], es: ['b'] })
          expect(updated.localizedTexts).toMatchObject({ en: ['English'], es: ['Spanish'] })
        })

        test('should apply different relationship operations per locale in a single update', async ({
          nextbase,
        }) => {
          const updated = await updateAndRead({
            nextbase,
            data: { localizedRelationship: { en: { $push: spanish }, es: { $remove: spanish } } },
          })

          expect(updated.localizedRelationship).toEqual({ en: [english, spanish] })
        })

        test('should scope relationship pushes and removals to the inherited locale', async ({
          nextbase,
        }) => {
          const pushed = await updateAndRead({
            nextbase,
            data: { metadata: { en: { related: { $push: spanish } } } },
          })

          expect(pushed.metadata).toMatchObject({
            en: { related: [english, spanish] },
            es: { related: [spanish] },
          })

          const removed = await updateAndRead({
            nextbase,
            data: { metadata: { en: { related: { $remove: spanish } } } },
          })

          expect(removed.metadata).toMatchObject({
            en: { related: [english] },
            es: { related: [spanish] },
          })
        })
      })
    })

    test('arrays should work with both long field names and dbName', async ({ nextbase }) => {
      const { id } = await nextbase.create({
        collection: 'aliases',
        data: {
          thisIsALongFieldNameThatCanCauseAPostgresErrorEvenThoughWeSetAShorterDBName: [
            {
              nestedArray: [{ text: 'some-text' }],
            },
          ],
        },
        overrideAccess: true,
      })
      const res = await nextbase.findByID({ id, collection: 'aliases', overrideAccess: true })
      expect(
        res.thisIsALongFieldNameThatCanCauseAPostgresErrorEvenThoughWeSetAShorterDBName,
      ).toHaveLength(1)
      const item =
        res.thisIsALongFieldNameThatCanCauseAPostgresErrorEvenThoughWeSetAShorterDBName?.[0]
      assert(item)
      expect(item.nestedArray).toHaveLength(1)
      expect(item.nestedArray?.[0]?.text).toBe('some-text')
    })
  })

  test.describe('transactions', () => {
    test.options.describe('pagination', { db: 'mongo' }, () => {
      const createdDocs: { collection: CollectionSlug; id: number | string }[] = []

      const trackCreatedDoc = (collection: CollectionSlug, id: number | string) => {
        createdDocs.push({ collection, id })
      }

      test.afterEach(async ({ nextbase }) => {
        for (const { collection, id } of [...createdDocs].reverse()) {
          await nextbase.delete({ collection, id, overrideAccess: true })
        }

        createdDocs.length = 0
      })

      test('should run paginated find operations inside a transaction session', async ({
        nextbase,
      }) => {
        const uniqueTitle = `transaction pagination ${randomUUID()}`
        const simpleOne = await nextbase.create({
          collection: 'simple',
          data: { text: `${uniqueTitle} simple one` },
          overrideAccess: true,
        })
        trackCreatedDoc('simple', simpleOne.id)

        const simpleTwo = await nextbase.create({
          collection: 'simple',
          data: { text: `${uniqueTitle} simple two` },
          overrideAccess: true,
        })
        trackCreatedDoc('simple', simpleTwo.id)

        const categoryOne = await nextbase.create({
          collection: 'categories',
          data: { title: `${uniqueTitle} category one` },
          overrideAccess: true,
        })
        trackCreatedDoc('categories', categoryOne.id)

        const categoryTwo = await nextbase.create({
          collection: 'categories',
          data: { title: `${uniqueTitle} category two` },
          overrideAccess: true,
        })
        trackCreatedDoc('categories', categoryTwo.id)

        const postOne = await nextbase.create({
          collection: postsSlug,
          data: {
            category: categoryOne.id,
            title: `${uniqueTitle} post one`,
          },
          overrideAccess: true,
        })
        trackCreatedDoc(postsSlug, postOne.id)

        const postTwo = await nextbase.create({
          collection: postsSlug,
          data: {
            category: categoryTwo.id,
            title: `${uniqueTitle} post two`,
          },
          overrideAccess: true,
        })
        trackCreatedDoc(postsSlug, postTwo.id)

        const req = {
          nextbase,
          user,
        } as unknown as NextbaseRequest

        await initTransaction(req)

        let aggregatePaginatedResult!: PaginatedDocs<unknown>
        let modelPaginatedResult!: PaginatedDocs<unknown>

        try {
          modelPaginatedResult = await nextbase.find({
            collection: 'simple',
            limit: 1,
            page: 1,
            req,
            where: {
              text: {
                contains: uniqueTitle,
              },
            },
          })

          aggregatePaginatedResult = await nextbase.find({
            collection: postsSlug,
            limit: 1,
            page: 1,
            req,
            sort: 'category.title',
            where: {
              title: {
                contains: uniqueTitle,
              },
            },
          })

          await commitTransaction(req)
        } catch (error) {
          await killTransaction(req)
          throw error
        }

        expect(modelPaginatedResult.totalDocs).toBe(2)
        expect(modelPaginatedResult.docs).toHaveLength(1)
        expect(modelPaginatedResult.hasNextPage).toBe(true)

        expect(aggregatePaginatedResult.totalDocs).toBe(2)
        expect(aggregatePaginatedResult.docs).toHaveLength(1)
        expect(aggregatePaginatedResult.hasNextPage).toBe(true)
      })
    })

    test.describe('local api', () => {
      // sqlite cannot handle concurrent write transactions
      if (
        !['cosmosdb', 'd1', 'firestore', 'sqlite', 'sqlite-uuid', 'sqlite-uuidv7'].includes(
          process.env.NEXTBASE_DATABASE || '',
        )
      ) {
        test('should commit multiple operations in isolation', async ({ nextbase }) => {
          const req = {
            nextbase,
            user,
          } as unknown as NextbaseRequest

          await initTransaction(req)

          const first = await nextbase.create({
            collection,
            data: {
              title,
            },
            overrideAccess: true,
            req,
          })

          await expect(() =>
            nextbase.findByID({
              id: first.id,
              collection,
              overrideAccess: true,
              // omitting req for isolation
            }),
          ).rejects.toThrow('Not Found')

          const second = await nextbase.create({
            collection,
            data: {
              title,
            },
            overrideAccess: true,
            req,
          })

          await commitTransaction(req)
          expect(req.transactionID).toBeUndefined()

          const firstResult = await nextbase.findByID({
            id: first.id,
            collection,
            overrideAccess: true,
            req,
          })
          const secondResult = await nextbase.findByID({
            id: second.id,
            collection,
            overrideAccess: true,
            req,
          })

          expect(firstResult.id).toStrictEqual(first.id)
          expect(secondResult.id).toStrictEqual(second.id)
        })

        test('should commit multiple operations async', async ({ nextbase }) => {
          const req = {
            nextbase,
            user,
          } as unknown as NextbaseRequest

          let first
          let second

          const firstReq = nextbase
            .create({
              collection,
              data: {
                title,
              },
              overrideAccess: true,
              req: isolateObjectProperty(req, 'transactionID'),
            })
            .then((res) => {
              first = res
            })

          const secondReq = nextbase
            .create({
              collection,
              data: {
                title,
              },
              overrideAccess: true,
              req: isolateObjectProperty(req, 'transactionID'),
            })
            .then((res) => {
              second = res
            })

          await Promise.all([firstReq, secondReq])

          expect(req.transactionID).toBeUndefined()

          const firstResult = await nextbase.findByID({
            id: first.id,
            collection,
            overrideAccess: true,
          })
          const secondResult = await nextbase.findByID({
            id: second.id,
            collection,
            overrideAccess: true,
          })

          expect(firstResult.id).toStrictEqual(first.id)
          expect(secondResult.id).toStrictEqual(second.id)
        })

        test('should rollback operations on failure', async ({ nextbase }) => {
          const req = {
            nextbase,
            user,
          } as unknown as NextbaseRequest

          await initTransaction(req)

          const first = await nextbase.create({
            collection,
            data: {
              title,
            },
            overrideAccess: true,
            req,
          })

          try {
            await nextbase.create({
              collection,
              data: {
                throwAfterChange: true,
                title,
              },
              overrideAccess: true,
              req,
            })
          } catch (error: unknown) {
            // catch error and carry on
          }

          expect(req.transactionID).toBeFalsy()

          // this should not do anything but is needed to be certain about the next assertion
          await commitTransaction(req)

          await expect(() =>
            nextbase.findByID({
              id: first.id,
              collection,
              overrideAccess: true,
              req,
            }),
          ).rejects.toThrow('Not Found')
        })

        test('should not roll back the caller transaction when a nested read throws', async ({
          nextbase,
        }) => {
          const missing = await nextbase.create({
            collection,
            data: {
              title,
            },
            overrideAccess: true,
          })

          await nextbase.delete({
            id: missing.id,
            collection,
            overrideAccess: true,
          })

          const req = {
            nextbase,
            user,
          } as unknown as NextbaseRequest

          await initTransaction(req)

          const created = await nextbase.create({
            collection,
            data: {
              title,
            },
            overrideAccess: true,
            req,
          })

          // Hooks commonly look up a related doc and tolerate it being gone. A read
          // operation does not own the transaction, so its failure must not discard the
          // writes already made on this req.
          await expect(() =>
            nextbase.findByID({
              id: missing.id,
              collection,
              overrideAccess: true,
              req,
            }),
          ).rejects.toThrow('Not Found')

          expect(req.transactionID).toBeTruthy()

          await commitTransaction(req)

          const result = await nextbase.findByID({
            id: created.id,
            collection,
            overrideAccess: true,
          })

          expect(result.id).toStrictEqual(created.id)

          await nextbase.delete({
            id: created.id,
            collection,
            overrideAccess: true,
          })
        })
      }

      test.options(
        'should throw error when beginTransaction fails to connect (drizzle)',
        {
          db: (adapter) => adapter.startsWith('postgres') || adapter === 'supabase',
        },
        async ({ nextbase }) => {
          const db = nextbase.db as unknown as Record<string, unknown>
          const originalDrizzle = db.drizzle
          try {
            db.drizzle = {
              transaction: () => Promise.reject(new Error('connection refused')),
            }

            await expect(() => nextbase.db.beginTransaction()).rejects.toThrow(/connection refused/)
          } finally {
            db.drizzle = originalDrizzle
          }
        },
      )

      test.options(
        'should throw error when beginTransaction fails to connect (mongo)',
        {
          db: (adapter) =>
            adapter === 'mongodb' || adapter === 'mongodb-atlas' || adapter === 'documentdb',
        },
        async ({ nextbase }) => {
          const db = nextbase.db as unknown as Record<string, unknown>
          const originalConnection = db.connection
          try {
            db.connection = {
              getClient: () => ({
                startSession: () => {
                  throw new Error('connection refused')
                },
              }),
            }

            await expect(() => nextbase.db.beginTransaction()).rejects.toThrow(/connection refused/)
          } finally {
            db.connection = originalConnection
          }
        },
      )

      test.describe('disableTransaction', () => {
        let disabledTransactionPost
        test.beforeAll(async ({ nextbaseInstance: nextbase }) => {
          disabledTransactionPost = await nextbase.create({
            collection,
            data: {
              title,
            },
            depth: 0,
            disableTransaction: true,
            overrideAccess: true,
          })
        })
        test('should not use transaction calling create() with disableTransaction', () => {
          expect(disabledTransactionPost.hasTransaction).toBeFalsy()
        })
        test('should not use transaction calling update() with disableTransaction', async ({
          nextbase,
        }) => {
          const result = await nextbase.update({
            id: disabledTransactionPost.id,
            collection,
            data: {
              title,
            },
            disableTransaction: true,
            overrideAccess: true,
          })

          expect(result.hasTransaction).toBeFalsy()
        })
        test('should not use transaction calling delete() with disableTransaction', async ({
          nextbase,
        }) => {
          const result = await nextbase.delete({
            id: disabledTransactionPost.id,
            collection,
            data: {
              title,
            },
            disableTransaction: true,
            overrideAccess: true,
          })

          expect(result.hasTransaction).toBeFalsy()
        })
      })
    })
  })

  test.describe('local API', () => {
    test('should support `limit` arg in bulk updates', async ({ nextbase }) => {
      for (let i = 0; i < 10; i++) {
        await nextbase.create({
          collection,
          data: {
            title: 'hello',
          },
          overrideAccess: true,
        })
      }

      const updateResult = await nextbase.update({
        collection,
        data: {
          title: 'world',
        },
        limit: 5,
        overrideAccess: true,
        where: {
          title: { equals: 'hello' },
        },
      })

      const findResult = await nextbase.find({
        collection,
        overrideAccess: true,
        where: {
          title: { exists: true },
        },
      })

      const helloDocs = findResult.docs.filter((doc) => doc.title === 'hello')
      const worldDocs = findResult.docs.filter((doc) => doc.title === 'world')

      expect(updateResult.docs).toHaveLength(5)
      expect(updateResult.docs[0].title).toStrictEqual('world')
      expect(helloDocs).toHaveLength(5)
      expect(worldDocs).toHaveLength(5)
    })

    test('should bulk update with bulkOperationsSingleTransaction: true', async ({ nextbase }) => {
      const originalValue = nextbase.db.bulkOperationsSingleTransaction
      nextbase.db.bulkOperationsSingleTransaction = true

      try {
        const posts = await Promise.all([
          nextbase.create({ collection, data: { title: 'test1' }, overrideAccess: true }),
          nextbase.create({ collection, data: { title: 'test2' }, overrideAccess: true }),
          nextbase.create({ collection, data: { title: 'test3' }, overrideAccess: true }),
        ])

        const result = await nextbase.update({
          collection,
          data: { title: 'updated' },
          overrideAccess: true,
          where: { id: { in: posts.map((p) => p.id) } },
        })

        expect(result.docs).toHaveLength(3)
        expect(result.errors).toHaveLength(0)
      } finally {
        nextbase.db.bulkOperationsSingleTransaction = originalValue
      }
    })

    test('should bulk delete with bulkOperationsSingleTransaction: true', async ({ nextbase }) => {
      const originalValue = nextbase.db.bulkOperationsSingleTransaction
      nextbase.db.bulkOperationsSingleTransaction = true

      try {
        const posts = await Promise.all([
          nextbase.create({ collection, data: { title: 'toDelete1' }, overrideAccess: true }),
          nextbase.create({ collection, data: { title: 'toDelete2' }, overrideAccess: true }),
        ])

        const result = await nextbase.delete({
          collection,
          overrideAccess: true,
          where: { id: { in: posts.map((p) => p.id) } },
        })

        expect(result.docs).toHaveLength(2)
        expect(result.errors).toHaveLength(0)
      } finally {
        nextbase.db.bulkOperationsSingleTransaction = originalValue
      }
    })

    test('should CRUD point field', async ({ nextbase }) => {
      const result = await nextbase.create({
        collection: 'default-values',
        data: {
          point: [5, 10],
        },
        overrideAccess: true,
      })

      expect(result.point).toEqual([5, 10])
    })

    test('ensure updateMany updates all docs and respects where query', async ({ nextbase }) => {
      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {
          id: {
            exists: true,
          },
        },
      })

      await nextbase.create({
        collection: postsSlug,
        data: {
          title: 'notupdated',
        },
        overrideAccess: true,
      })

      // Create 5 posts
      for (let i = 0; i < 5; i++) {
        await nextbase.create({
          collection: postsSlug,
          data: {
            title: `v1 ${i}`,
          },
          overrideAccess: true,
        })
      }

      const result = await nextbase.db.updateMany({
        collection: postsSlug,
        data: {
          title: 'updated',
        },
        where: {
          title: {
            not_equals: 'notupdated',
          },
        },
      })

      expect(result?.length).toBe(5)
      expect(result?.[0]?.title).toBe('updated')
      expect(result?.[4]?.title).toBe('updated')

      // Ensure all posts minus the one we don't want updated are updated
      const { docs } = await nextbase.find({
        collection: postsSlug,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        where: {
          title: {
            equals: 'updated',
          },
        },
      })

      expect(docs).toHaveLength(5)
      expect(docs?.[0]?.title).toBe('updated')
      expect(docs?.[4]?.title).toBe('updated')

      const { docs: notUpdatedDocs } = await nextbase.find({
        collection: postsSlug,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        where: {
          title: {
            not_equals: 'updated',
          },
        },
      })

      expect(notUpdatedDocs).toHaveLength(1)
      expect(notUpdatedDocs?.[0]?.title).toBe('notupdated')
    })

    test('ensure updateMany respects limit', async ({ nextbase }) => {
      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {
          id: {
            exists: true,
          },
        },
      })

      // Create 11 posts
      for (let i = 0; i < 11; i++) {
        await nextbase.create({
          collection: postsSlug,
          data: {
            title: 'not updated',
          },
          overrideAccess: true,
        })
      }

      const result = await nextbase.db.updateMany({
        collection: postsSlug,
        data: {
          title: 'updated',
        },
        limit: 5,
        where: {
          id: {
            exists: true,
          },
        },
      })

      expect(result?.length).toBe(5)
      expect(result?.[0]?.title).toBe('updated')
      expect(result?.[4]?.title).toBe('updated')

      // Ensure all posts minus the one we don't want updated are updated
      const { docs } = await nextbase.find({
        collection: postsSlug,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        where: {
          title: {
            equals: 'updated',
          },
        },
      })

      expect(docs).toHaveLength(5)
      expect(docs?.[0]?.title).toBe('updated')
      expect(docs?.[4]?.title).toBe('updated')

      const { docs: notUpdatedDocs } = await nextbase.find({
        collection: postsSlug,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        where: {
          title: {
            equals: 'not updated',
          },
        },
      })

      expect(notUpdatedDocs).toHaveLength(6)
      expect(notUpdatedDocs?.[0]?.title).toBe('not updated')
      expect(notUpdatedDocs?.[5]?.title).toBe('not updated')
    })

    test('ensure updateMany respects limit and sort', async ({ nextbase }) => {
      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {
          id: {
            exists: true,
          },
        },
      })

      const numbers = Array.from({ length: 11 }, (_, i) => i)

      // shuffle the numbers
      numbers.sort(() => Math.random() - 0.5)

      // create 11 documents numbered 0-10, but in random order
      for (const i of numbers) {
        await nextbase.create({
          collection: postsSlug,
          data: {
            number: i,
            title: 'not updated',
          },
          overrideAccess: true,
        })
      }

      const result = await nextbase.db.updateMany({
        collection: postsSlug,
        data: {
          title: 'updated',
        },
        limit: 5,
        sort: 'number',
        where: {
          id: {
            exists: true,
          },
        },
      })

      expect(result?.length).toBe(5)

      for (let i = 0; i < 5; i++) {
        expect(result?.[i]?.number).toBe(i)
        expect(result?.[i]?.title).toBe('updated')
      }

      // Ensure all posts minus the one we don't want updated are updated
      const { docs } = await nextbase.find({
        collection: postsSlug,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        sort: 'number',
        where: {
          title: {
            equals: 'updated',
          },
        },
      })

      expect(docs).toHaveLength(5)
      for (let i = 0; i < 5; i++) {
        expect(docs?.[i]?.number).toBe(i)
        expect(docs?.[i]?.title).toBe('updated')
      }
    })

    test('ensure nextbase.update operation respects limit and sort', async ({ nextbase }) => {
      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {
          id: {
            exists: true,
          },
        },
      })

      const numbers = Array.from({ length: 11 }, (_, i) => i)

      // shuffle the numbers
      numbers.sort(() => Math.random() - 0.5)

      // create 11 documents numbered 0-10, but in random order
      for (const i of numbers) {
        await nextbase.create({
          collection: postsSlug,
          data: {
            number: i,
            title: 'not updated',
          },
          overrideAccess: true,
        })
      }

      const result = await nextbase.update({
        collection: postsSlug,
        data: {
          title: 'updated',
        },
        limit: 5,
        overrideAccess: true,
        sort: 'number',
        where: {
          id: {
            exists: true,
          },
        },
      })

      expect(result?.docs.length).toBe(5)

      for (let i = 0; i < 5; i++) {
        expect(result?.docs?.[i]?.number).toBe(i)
        expect(result?.docs?.[i]?.title).toBe('updated')
      }

      // Ensure all posts minus the one we don't want updated are updated
      const { docs } = await nextbase.find({
        collection: postsSlug,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        sort: 'number',
        where: {
          title: {
            equals: 'updated',
          },
        },
      })

      expect(docs).toHaveLength(5)
      for (let i = 0; i < 5; i++) {
        expect(docs?.[i]?.number).toBe(i)
        expect(docs?.[i]?.title).toBe('updated')
      }
    })

    test('ensure updateMany respects limit and negative sort', async ({ nextbase }) => {
      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {
          id: {
            exists: true,
          },
        },
      })

      const numbers = Array.from({ length: 11 }, (_, i) => i)

      // shuffle the numbers
      numbers.sort(() => Math.random() - 0.5)

      // create 11 documents numbered 0-10, but in random order
      for (const i of numbers) {
        await nextbase.create({
          collection: postsSlug,
          data: {
            number: i,
            title: 'not updated',
          },
          overrideAccess: true,
        })
      }

      const result = await nextbase.db.updateMany({
        collection: postsSlug,
        data: {
          title: 'updated',
        },
        limit: 5,
        sort: '-number',
        where: {
          id: {
            exists: true,
          },
        },
      })

      expect(result?.length).toBe(5)

      for (let i = 10; i > 5; i--) {
        expect(result?.[-i + 10]?.number).toBe(i)
        expect(result?.[-i + 10]?.title).toBe('updated')
      }

      // Ensure all posts minus the one we don't want updated are updated
      const { docs } = await nextbase.find({
        collection: postsSlug,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        sort: '-number',
        where: {
          title: {
            equals: 'updated',
          },
        },
      })

      expect(docs).toHaveLength(5)
      for (let i = 10; i > 5; i--) {
        expect(docs?.[-i + 10]?.number).toBe(i)
        expect(docs?.[-i + 10]?.title).toBe('updated')
      }
    })

    test('ensure nextbase.update operation respects limit and negative sort', async ({
      nextbase,
    }) => {
      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {
          id: {
            exists: true,
          },
        },
      })

      const numbers = Array.from({ length: 11 }, (_, i) => i)

      // shuffle the numbers
      numbers.sort(() => Math.random() - 0.5)

      // create 11 documents numbered 0-10, but in random order
      for (const i of numbers) {
        await nextbase.create({
          collection: postsSlug,
          data: {
            number: i,
            title: 'not updated',
          },
          overrideAccess: true,
        })
      }

      const result = await nextbase.update({
        collection: postsSlug,
        data: {
          title: 'updated',
        },
        limit: 5,
        overrideAccess: true,
        sort: '-number',
        where: {
          id: {
            exists: true,
          },
        },
      })

      expect(result?.docs?.length).toBe(5)

      for (let i = 10; i > 5; i--) {
        expect(result?.docs?.[-i + 10]?.number).toBe(i)
        expect(result?.docs?.[-i + 10]?.title).toBe('updated')
      }

      // Ensure all posts minus the one we don't want updated are updated
      const { docs } = await nextbase.find({
        collection: postsSlug,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        sort: '-number',
        where: {
          title: {
            equals: 'updated',
          },
        },
      })

      expect(docs).toHaveLength(5)
      for (let i = 10; i > 5; i--) {
        expect(docs?.[-i + 10]?.number).toBe(i)
        expect(docs?.[-i + 10]?.title).toBe('updated')
      }
    })

    test('ensure updateMany correctly handles 0 limit', async ({ nextbase }) => {
      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {
          id: {
            exists: true,
          },
        },
      })

      // Create 5 posts
      for (let i = 0; i < 5; i++) {
        await nextbase.create({
          collection: postsSlug,
          data: {
            title: 'not updated',
          },
          overrideAccess: true,
        })
      }

      const result = await nextbase.db.updateMany({
        collection: postsSlug,
        data: {
          title: 'updated',
        },
        limit: 0,
        where: {
          id: {
            exists: true,
          },
        },
      })

      expect(result?.length).toBe(5)
      expect(result?.[0]?.title).toBe('updated')
      expect(result?.[4]?.title).toBe('updated')

      // Ensure all posts are updated. limit: 0 should mean unlimited
      const { docs } = await nextbase.find({
        collection: postsSlug,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        where: {
          title: {
            equals: 'updated',
          },
        },
      })

      expect(docs).toHaveLength(5)
      expect(docs?.[0]?.title).toBe('updated')
      expect(docs?.[4]?.title).toBe('updated')
    })

    test('ensure updateMany correctly handles -1 limit', async ({ nextbase }) => {
      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {
          id: {
            exists: true,
          },
        },
      })

      // Create 5 posts
      for (let i = 0; i < 5; i++) {
        await nextbase.create({
          collection: postsSlug,
          data: {
            title: 'not updated',
          },
          overrideAccess: true,
        })
      }

      const result = await nextbase.db.updateMany({
        collection: postsSlug,
        data: {
          title: 'updated',
        },
        limit: -1,
        where: {
          id: {
            exists: true,
          },
        },
      })

      expect(result?.length).toBe(5)
      expect(result?.[0]?.title).toBe('updated')
      expect(result?.[4]?.title).toBe('updated')

      // Ensure all posts are updated. limit: -1 should mean unlimited
      const { docs } = await nextbase.find({
        collection: postsSlug,
        depth: 0,
        overrideAccess: true,
        pagination: false,
        where: {
          title: {
            equals: 'updated',
          },
        },
      })

      expect(docs).toHaveLength(5)
      expect(docs?.[0]?.title).toBe('updated')
      expect(docs?.[4]?.title).toBe('updated')
    })

    test('ensure updateOne does not create new document if `where` query has no results', async ({
      nextbase,
    }) => {
      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {
          id: {
            exists: true,
          },
        },
      })

      await nextbase.db.updateOne({
        collection: postsSlug,
        data: {
          title: 'updated',
        },
        where: {
          title: {
            equals: 'does not exist',
          },
        },
      })

      const allPosts = await nextbase.db.find({
        collection: postsSlug,
        pagination: false,
      })

      expect(allPosts.docs).toHaveLength(0)
    })

    test('ensure updateMany does not create new document if `where` query has no results', async ({
      nextbase,
    }) => {
      await nextbase.db.deleteMany({
        collection: postsSlug,
        where: {
          id: {
            exists: true,
          },
        },
      })

      await nextbase.db.updateMany({
        collection: postsSlug,
        data: {
          title: 'updated',
        },
        where: {
          title: {
            equals: 'does not exist',
          },
        },
      })

      const allPosts = await nextbase.db.find({
        collection: postsSlug,
        pagination: false,
      })

      expect(allPosts.docs).toHaveLength(0)
    })
  })

  test.describe('Error Handler', () => {
    test('should return proper top-level field validation errors', async ({ nextbase }) => {
      let errorMessage: string = ''

      try {
        await nextbase.create({
          collection: postsSlug,
          data: {
            // @ts-expect-error
            title: undefined,
          },
          overrideAccess: true,
        })
      } catch (e: any) {
        errorMessage = e.message
      }

      expect(errorMessage).toBe('The following field is invalid: Title')
    })

    test('should return validation errors in response', async ({ nextbase }) => {
      try {
        await nextbase.create({
          collection: postsSlug,
          data: {
            D1: {
              D2: {
                D3: {
                  // @ts-expect-error
                  D4: {},
                },
              },
            },
            title: 'Title',
          },
          overrideAccess: true,
        })
      } catch (e: any) {
        expect(e.message).toMatch(
          nextbase.db.name === 'mongoose'
            ? 'posts validation failed: D1.D2.D3.D4: Cast to string failed for value "{}" (type Object) at path "D4"'
            : nextbase.db.name === 'sqlite'
              ? 'SQLite3 can only bind numbers, strings, bigints, buffers, and null'
              : '',
        )
      }
    })

    test('should return validation errors with proper field paths for unnamed fields', async ({
      nextbase,
    }) => {
      try {
        await nextbase.create({
          collection: errorOnUnnamedFieldsSlug,
          data: {
            groupWithinUnnamedTab: {
              // @ts-expect-error
              text: undefined,
            },
          },
          overrideAccess: true,
        })
      } catch (e: any) {
        expect(e.data?.errors?.[0]?.path).toBe('groupWithinUnnamedTab.text')
      }
    })
  })

  test.describe('defaultValue', () => {
    test('should set default value from db.create', async ({ nextbase }) => {
      // call the db adapter create directly to bypass Nextbase's default value assignment
      const result = await nextbase.db.create({
        collection: 'default-values',
        data: {
          // for drizzle DBs, we need to pass an array of objects to test subfields
          array: [{ id: 1 }],
          title: 'hello',
        },
        req: undefined,
      })

      expect(result.defaultValue).toStrictEqual('default value from database')
      expect(result.array[0].defaultValue).toStrictEqual('default value from database')
      expect(result.group.defaultValue).toStrictEqual('default value from database')
      expect(result.select).toStrictEqual('default')
      expect(result.point).toStrictEqual({ type: 'Point', coordinates: [10, 20] })
      expect(result.escape).toStrictEqual("Thanks, we're excited for you to join us.")
    })
  })

  test.describe('reserved field names', () => {
    test('should query a collection with an array field named `numbers`, `texts`, or `rels`', async ({
      nextbase,
    }) => {
      const created = await nextbase.create({
        collection: 'reserved-field-names',
        overrideAccess: true,
        data: {
          locales: [{ value: 'en' }],
          numbers: [{ drawPosition: 1 }],
          texts: [{ value: 'hello' }],
          rels: [{ value: 'world' }],
        },
      })

      const found = await nextbase.findByID({
        collection: 'reserved-field-names',
        id: created.id,
        overrideAccess: true,
      })

      expect(found.locales?.[0]?.value).toStrictEqual('en')
      expect(found.numbers?.[0]?.drawPosition).toStrictEqual(1)
      expect(found.texts?.[0]?.value).toStrictEqual('hello')
      expect(found.rels?.[0]?.value).toStrictEqual('world')

      await nextbase.delete({
        collection: 'reserved-field-names',
        id: created.id,
        overrideAccess: true,
      })
    })

    test('should update a collection with array fields named `numbers`, `texts`, or `rels`', async ({
      nextbase,
    }) => {
      const created = await nextbase.create({
        collection: 'reserved-field-names',
        overrideAccess: true,
        data: {
          numbers: [{ drawPosition: 1 }, { drawPosition: 2 }],
          texts: [{ value: 'first' }, { value: 'second' }],
          rels: [{ value: 'first' }, { value: 'second' }],
        },
      })

      // Shortening the arrays makes the update clear rows at the indexes they no longer use.
      const updated = await nextbase.update({
        collection: 'reserved-field-names',
        id: created.id,
        overrideAccess: true,
        data: {
          numbers: [{ drawPosition: 3 }],
          texts: [{ value: 'third' }],
          rels: [{ value: 'third' }],
        },
      })

      expect(updated.numbers?.map((row) => row.drawPosition)).toStrictEqual([3])
      expect(updated.texts?.map((row) => row.value)).toStrictEqual(['third'])
      expect(updated.rels?.map((row) => row.value)).toStrictEqual(['third'])
    })

    test('should keep arrays apart when the renamed table name is taken by another array', async ({
      nextbase,
    }) => {
      const created = await nextbase.create({
        collection: 'reserved-field-name-clashes',
        overrideAccess: true,
        data: {
          numbers: [{ drawPosition: 1 }, { drawPosition: 2 }],
          numbersField: [{ label: 'first' }],
          scores: [10, 20, 30],
        },
      })

      const found = await nextbase.findByID({
        collection: 'reserved-field-name-clashes',
        id: created.id,
        overrideAccess: true,
      })

      expect(found.numbers?.map((row) => row.drawPosition)).toStrictEqual([1, 2])
      expect(found.numbersField?.map((row) => row.label)).toStrictEqual(['first'])
      expect(found.scores).toStrictEqual([10, 20, 30])

      await nextbase.delete({
        collection: 'reserved-field-name-clashes',
        id: created.id,
        overrideAccess: true,
      })
    })

    test('should save drafts and publish an array renamed for the numbers table', async ({
      nextbase,
    }) => {
      // The main `numbers` array table is renamed, but its versions table keeps its name.
      const created = await nextbase.create({
        collection: 'reserved-field-name-clashes',
        overrideAccess: true,
        data: {
          _status: 'published',
          numbers: [{ drawPosition: 1 }],
          scores: [10],
        },
      })

      await nextbase.update({
        collection: 'reserved-field-name-clashes',
        id: created.id,
        draft: true,
        overrideAccess: true,
        data: {
          numbers: [{ drawPosition: 2 }],
          scores: [20],
        },
      })

      const published = await nextbase.findByID({
        collection: 'reserved-field-name-clashes',
        id: created.id,
        overrideAccess: true,
      })

      const draft = await nextbase.findByID({
        collection: 'reserved-field-name-clashes',
        id: created.id,
        draft: true,
        overrideAccess: true,
      })

      expect(published.numbers?.map((row) => row.drawPosition)).toStrictEqual([1])
      expect(published.scores).toStrictEqual([10])
      expect(draft.numbers?.map((row) => row.drawPosition)).toStrictEqual([2])
      expect(draft.scores).toStrictEqual([20])

      await nextbase.update({
        collection: 'reserved-field-name-clashes',
        id: created.id,
        overrideAccess: true,
        data: {
          _status: 'published',
          numbers: [{ drawPosition: 2 }],
          scores: [20],
        },
      })

      const republished = await nextbase.findByID({
        collection: 'reserved-field-name-clashes',
        id: created.id,
        overrideAccess: true,
      })

      const { docs: versions } = await nextbase.findVersions({
        collection: 'reserved-field-name-clashes',
        overrideAccess: true,
        sort: 'createdAt',
        where: { parent: { equals: created.id } },
      })

      expect(republished.numbers?.map((row) => row.drawPosition)).toStrictEqual([2])
      expect(republished.scores).toStrictEqual([20])
      expect(
        versions.map((version) => version.version.numbers?.map((row) => row.drawPosition)),
      ).toStrictEqual([[1], [2], [2]])
    })

    test('should read an array whose only localized field is a hasMany number', async ({
      nextbase,
    }) => {
      const created = await nextbase.create({
        collection: 'reserved-field-name-clashes',
        overrideAccess: true,
        data: {
          localizedScores: [{ values: [1, 2] }],
        },
      })

      const found = await nextbase.findByID({
        collection: 'reserved-field-name-clashes',
        id: created.id,
        overrideAccess: true,
      })

      expect(found.localizedScores?.map((row) => row.values)).toStrictEqual([[1, 2]])
    })
  })

  test.options.describe('Schema generation', { db: 'drizzle' }, () => {
    test('should generate Drizzle Postgres schema', async ({ nextbase }) => {
      const generatedAdapterName = process.env.NEXTBASE_DATABASE
      if (!generatedAdapterName?.includes('postgres') && generatedAdapterName !== 'supabase') {
        return
      }

      const outputFile = path.resolve(dirname, `${generatedAdapterName}.generated-schema.ts`)

      await nextbase.db.generateSchema({
        outputFile,
      })

      const module = await import(outputFile)

      // Confirm that the generated module exports every relation
      for (const relation in nextbase.db.relations) {
        expect(module).toHaveProperty(relation)
      }

      // Confirm that module exports every table
      for (const table in nextbase.db.tables) {
        expect(module).toHaveProperty(table)
      }

      // Confirm that module exports every enum
      for (const enumName in nextbase.db.enums) {
        expect(module).toHaveProperty(enumName)
      }
    })

    test('should not duplicate explicitly defined draft status options', async ({ nextbase }) => {
      const generatedAdapterName = process.env.NEXTBASE_DATABASE
      if (!generatedAdapterName?.includes('postgres') && generatedAdapterName !== 'supabase') {
        return
      }

      const outputFile = path.resolve(dirname, `${generatedAdapterName}.generated-schema.ts`)

      await nextbase.db.generateSchema({
        outputFile,
      })

      const module = await import(outputFile)

      expect(module.enum_categories_status?.enumValues).toEqual(['draft', 'published'])
      expect(module.enum__categories_v_version_status?.enumValues).toEqual(['draft', 'published'])
    })

    test('should generate Drizzle SQLite schema', async ({ nextbase }) => {
      const generatedAdapterName = process.env.NEXTBASE_DATABASE
      if (!generatedAdapterName?.includes('sqlite')) {
        return
      }

      const outputFile = path.resolve(dirname, `${generatedAdapterName}.generated-schema.ts`)

      await nextbase.db.generateSchema({
        outputFile,
      })

      const module = await import(outputFile)

      // Confirm that the generated module exports every relation
      for (const relation in nextbase.db.relations) {
        expect(module).toHaveProperty(relation)
      }

      // Confirm that module exports every table
      for (const table in nextbase.db.tables) {
        expect(module).toHaveProperty(table)
      }
    })
  })

  test.options.describe(
    'locale table indexes (Postgres)',
    { db: (adapter) => adapter.startsWith('postgres') || adapter.startsWith('vercel-postgres') },
    () => {
      const getUniqueLocaleIndexColumns = async ({
        nextbase,
        tableName,
      }: {
        nextbase: Nextbase
        tableName: string
      }): Promise<string> => {
        const schemaName = (nextbase.db as any).schemaName || 'public'
        const result = await (nextbase.db as any).drizzle.execute(sql`
          SELECT indexdef FROM pg_indexes
          WHERE schemaname = ${schemaName}
            AND tablename = ${tableName}
            AND indexdef ILIKE '%unique%'
            AND indexdef ILIKE '%_parent_id%'
            AND indexdef ILIKE '%_locale%'
        `)

        const indexdef = result.rows[0]?.indexdef as string | undefined

        if (!indexdef) {
          throw new Error(`Expected a unique locale index on ${tableName}`)
        }

        // Return only the parenthesized column list, e.g. "_parent_id, _locale".
        return indexdef.slice(indexdef.lastIndexOf('(') + 1, indexdef.lastIndexOf(')'))
      }

      for (const tableName of ['customs_locales', '_customs_v_locales']) {
        test(`should lead the ${tableName} unique index with _parent_id`, async ({ nextbase }) => {
          const columns = await getUniqueLocaleIndexColumns({ nextbase, tableName })

          expect(columns).toContain('_parent_id')
          expect(columns.indexOf('_parent_id')).toBeLessThan(columns.indexOf('_locale'))
        })
      }
    },
  )

  test.options.describe(
    'locale table indexes (SQLite)',
    { db: (adapter) => adapter.startsWith('sqlite') },
    () => {
      const getUniqueLocaleIndexColumns = async ({
        nextbase,
        tableName,
      }: {
        nextbase: Nextbase
        tableName: string
      }): Promise<string> => {
        const rows = (await nextbase.db.drizzle.all(
          sql.raw(
            `SELECT name, sql FROM sqlite_master WHERE type='index' AND tbl_name='${tableName}'`,
          ),
        )) as { name: string; sql: null | string }[]

        const indexdef = rows.find(
          (row) =>
            typeof row.sql === 'string' &&
            row.sql.includes('_parent_id') &&
            row.sql.includes('_locale'),
        )?.sql

        if (!indexdef) {
          throw new Error(`Expected a unique locale index on ${tableName}`)
        }

        return indexdef.slice(indexdef.lastIndexOf('(') + 1, indexdef.lastIndexOf(')'))
      }

      for (const tableName of ['customs_locales', '_customs_v_locales']) {
        test(`should lead the ${tableName} unique index with _parent_id`, async ({ nextbase }) => {
          const columns = await getUniqueLocaleIndexColumns({ nextbase, tableName })

          expect(columns).toContain('_parent_id')
          expect(columns.indexOf('_parent_id')).toBeLessThan(columns.indexOf('_locale'))
        })
      }
    },
  )

  test.describe('drizzle: schema hooks', () => {
    test.beforeAll(() => {
      process.env.NEXTBASE_FORCE_DRIZZLE_PUSH = 'true'
    })

    // TODO: this test is currently not working, come back to fix in a separate PR, issue: 12907
    test.skip('should add tables with hooks', async ({ nextbase }) => {
      if (nextbase.db.name === 'mongoose') {
        return
      }

      let added_table_before: Table
      let added_table_after: Table

      if (nextbase.db.name.includes('postgres')) {
        const t = (nextbase.db.pgSchema?.table ?? drizzlePg.pgTable) as typeof drizzlePg.pgTable
        added_table_before = t('added_table_before', {
          id: drizzlePg.serial('id').primaryKey(),
          text: drizzlePg.text('text'),
        })

        added_table_after = t('added_table_after', {
          id: drizzlePg.serial('id').primaryKey(),
          text: drizzlePg.text('text'),
        })
      }

      if (nextbase.db.name.includes('sqlite')) {
        added_table_before = drizzleSqlite.sqliteTable('added_table_before', {
          id: drizzleSqlite.integer('id').primaryKey(),
          text: drizzleSqlite.text('text'),
        })

        added_table_after = drizzleSqlite.sqliteTable('added_table_after', {
          id: drizzleSqlite.integer('id').primaryKey(),
          text: drizzleSqlite.text('text'),
        })
      }

      nextbase.db.beforeSchemaInit = [
        ({ schema }) => ({
          ...schema,
          tables: {
            ...schema.tables,
            added_table_before,
          },
        }),
      ]

      nextbase.db.afterSchemaInit = [
        ({ schema }) => {
          return {
            ...schema,
            tables: {
              ...schema.tables,
              added_table_after,
            },
          }
        },
      ]

      delete nextbase.db.pool
      await nextbase.db.init()

      expect(nextbase.db.tables.added_table_before).toBeDefined()

      await nextbase.db.connect()

      await nextbase.db.execute({
        drizzle: nextbase.db.drizzle,
        raw: `INSERT into added_table_before (text) VALUES ('some-text')`,
      })

      const res_before = await nextbase.db.execute({
        drizzle: nextbase.db.drizzle,
        raw: 'SELECT * from added_table_before',
      })
      expect(res_before.rows[0].text).toBe('some-text')

      await nextbase.db.execute({
        drizzle: nextbase.db.drizzle,
        raw: `INSERT into added_table_after (text) VALUES ('some-text')`,
      })

      const res_after = await nextbase.db.execute({
        drizzle: nextbase.db.drizzle,
        raw: `SELECT * from added_table_after`,
      })

      expect(res_after.rows[0].text).toBe('some-text')
    })

    test('should extend the existing table with extra column and modify the existing column with enforcing DB level length', async ({
      nextbase,
    }) => {
      if (nextbase.db.name === 'mongoose') {
        return
      }

      const isSQLite = nextbase.db.name === 'sqlite'

      nextbase.db.afterSchemaInit = [
        ({ extendTable, schema }) => {
          extendTable({
            columns: {
              // SQLite doesn't have DB length enforcement
              ...(nextbase.db.name === 'postgres' && {
                city: drizzlePg.varchar('city', { length: 10 }),
              }),
              extraColumn: isSQLite
                ? drizzleSqlite.integer('extra_column')
                : drizzlePg.integer('extra_column'),
            },
            table: schema.tables.places,
          })

          return schema
        },
      ]

      delete nextbase.db.pool
      await nextbase.db.init()
      await nextbase.db.connect()

      expect(nextbase.db.tables.places.extraColumn).toBeDefined()

      await nextbase.create({
        collection: 'places',
        data: {
          city: 'Berlin',
          country: 'Germany',
        },
        overrideAccess: true,
      })

      const tableName = nextbase.db.schemaName ? `"${nextbase.db.schemaName}"."places"` : 'places'

      await nextbase.db.execute({
        drizzle: nextbase.db.drizzle,
        raw: `UPDATE ${tableName} SET extra_column = 10`,
      })

      const res_with_extra_col = await nextbase.db.execute({
        drizzle: nextbase.db.drizzle,
        raw: `SELECT * from ${tableName}`,
      })

      expect(res_with_extra_col.rows[0].extra_column).toBe(10)

      // SQLite doesn't have DB length enforcement
      if (nextbase.db.name === 'postgres') {
        await expect(
          nextbase.db.execute({
            drizzle: nextbase.db.drizzle,
            raw: `UPDATE ${tableName} SET city = 'MoreThan10Chars'`,
          }),
        ).rejects.toBeTruthy()
      }
    })

    test('should extend the existing table with composite unique and throw ValidationError on it', async ({
      nextbase,
    }) => {
      if (nextbase.db.name === 'mongoose') {
        return
      }

      const isSQLite = nextbase.db.name === 'sqlite'

      nextbase.db.afterSchemaInit = [
        ({ extendTable, schema }) => {
          extendTable({
            extraConfig: (t) => ({
              uniqueOnCityAndCountry: (isSQLite ? drizzleSqlite : drizzlePg)
                .unique()
                .on(t.city, t.country),
            }),
            table: schema.tables.places,
          })

          return schema
        },
      ]

      delete nextbase.db.pool
      await nextbase.db.init()
      await nextbase.db.connect()

      await nextbase.create({
        collection: 'places',
        data: {
          city: 'A',
          country: 'B',
        },
        overrideAccess: true,
      })

      await expect(
        nextbase.create({
          collection: 'places',
          data: {
            city: 'C',
            country: 'B',
          },
          overrideAccess: true,
        }),
      ).resolves.toBeTruthy()

      await expect(
        nextbase.create({
          collection: 'places',
          data: {
            city: 'A',
            country: 'D',
          },
          overrideAccess: true,
        }),
      ).resolves.toBeTruthy()

      await expect(
        nextbase.create({
          collection: 'places',
          data: {
            city: 'A',
            country: 'B',
          },
          overrideAccess: true,
        }),
      ).rejects.toBeTruthy()
    })
  })

  test.describe('virtual fields', () => {
    test('should not save a field with `virtual: true` to the db', async ({ nextbase }) => {
      const createRes = await nextbase.create({
        collection: 'fields-persistance',
        data: { array: [], text: 'asd', textHooked: 'asd' },
        overrideAccess: true,
      })

      const resLocal = await nextbase.findByID({
        id: createRes.id,
        collection: 'fields-persistance',
        overrideAccess: true,
      })

      const resDb = (await nextbase.db.findOne({
        collection: 'fields-persistance',
        req: {},
        where: { id: { equals: createRes.id } },
      })) as Record<string, unknown>

      expect(resDb.text).toBeUndefined()
      expect(resDb.array).toBeUndefined()
      expect(resDb.textHooked).toBeUndefined()

      expect(resLocal.textHooked).toBe('hooked')
    })

    test('should not save a nested field to tabs/row/collapsible with virtual: true to the db', async ({
      nextbase,
    }) => {
      const res = await nextbase.create({
        collection: 'fields-persistance',
        data: {
          textWithinCollapsible: '1',
          textWithinRow: '2',
          textWithinTabs: '3',
        },
        overrideAccess: true,
      })

      expect(res.textWithinCollapsible).toBeUndefined()
      expect(res.textWithinRow).toBeUndefined()
      expect(res.textWithinTabs).toBeUndefined()
    })

    test('should not save a virtual field inside a block to the db', async ({ nextbase }) => {
      const created = await nextbase.create({
        collection: fieldsPersistanceSlug,
        data: {
          blockWithVirtual: [
            {
              blockType: 'blockWithVirtual',
              text: 'some text',
              virtualField: 'should not be saved',
            },
          ],
        },
        overrideAccess: true,
      })

      const resDb = (await nextbase.db.findOne({
        collection: fieldsPersistanceSlug,
        req: {},
        where: { id: { equals: created.id } },
      })) as Record<string, unknown>

      const block = (resDb.blockWithVirtual as Record<string, unknown>[])?.[0]

      expect(block?.virtualField).toBeUndefined()
      expect(block?.text).toBe('some text')
    })

    test('should allow virtual field with reference', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: { title: 'my-title' },
        overrideAccess: true,
      })
      const { id } = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post.id },
        depth: 0,
        overrideAccess: true,
      })

      const doc = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
      })
      expect(doc.postTitle).toBe('my-title')
      const draft = await nextbase.find({
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
        where: { id: { equals: id } },
      })
      expect(draft.docs[0]?.postTitle).toBe('my-title')
    })

    test('should not break when using select', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: { title: 'my-title-10' },
        overrideAccess: true,
      })
      const { id } = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post.id },
        depth: 0,
        overrideAccess: true,
      })

      const doc = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
        select: { postTitle: true },
      })
      expect(doc.postTitle).toBe('my-title-10')
    })

    test('should respect hidden: true for virtual fields with reference', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: { title: 'my-title-3' },
        overrideAccess: true,
      })
      const { id } = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post.id },
        depth: 0,
        overrideAccess: true,
      })

      const doc = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
      })
      expect(doc.postTitleHidden).toBeUndefined()

      const doc_show = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
        showHiddenFields: true,
      })
      expect(doc_show.postTitleHidden).toBe('my-title-3')
    })

    test('should allow virtual field as reference to ID', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: { title: 'my-title' },
        overrideAccess: true,
      })
      const { id } = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post.id },
        depth: 0,
        overrideAccess: true,
      })

      const docDepth2 = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        overrideAccess: true,
      })
      expect(docDepth2.postID).toBe(post.id)
      const docDepth0 = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
      })
      expect(docDepth0.postID).toBe(post.id)
    })

    test('should allow virtual field as reference to custom ID', async ({ nextbase }) => {
      const customID = await nextbase.create({
        collection: 'custom-ids',
        data: {},
        overrideAccess: true,
      })
      const { id } = await nextbase.create({
        collection: 'virtual-relations',
        data: { customID: customID.id },
        depth: 0,
        overrideAccess: true,
      })

      const docDepth2 = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        overrideAccess: true,
      })
      expect(docDepth2.customIDValue).toBe(customID.id)
      const docDepth0 = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
      })
      expect(docDepth0.customIDValue).toBe(customID.id)
    })

    test('should allow deep virtual field as reference to ID', async ({ nextbase }) => {
      const category = await nextbase.create({
        collection: 'categories',
        data: { title: 'category-3' },
        overrideAccess: true,
      })
      const post = await nextbase.create({
        collection: 'posts',
        data: { category: category.id, title: 'my-title-3' },
        overrideAccess: true,
      })
      const { id } = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post.id },
        depth: 0,
        overrideAccess: true,
      })

      const docDepth2 = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        overrideAccess: true,
      })
      expect(docDepth2.postCategoryID).toBe(category.id)
      const docDepth0 = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
      })
      expect(docDepth0.postCategoryID).toBe(category.id)
    })

    test('should allow virtual field with reference localized', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: { localized: 'localized en', title: 'my-title' },
        overrideAccess: true,
      })

      await nextbase.update({
        id: post.id,
        collection: 'posts',
        data: { localized: 'localized es' },
        locale: 'es',
        overrideAccess: true,
      })

      const { id } = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post.id },
        depth: 0,
        overrideAccess: true,
      })

      let doc = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
      })
      expect(doc.postLocalized).toBe('localized en')

      doc = await nextbase.findByID({
        id,
        collection: 'virtual-relations',
        depth: 0,
        locale: 'es',
        overrideAccess: true,
      })
      expect(doc.postLocalized).toBe('localized es')
    })

    test('should allow to query by a virtual field with reference', async ({ nextbase }) => {
      await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
      await nextbase.delete({ collection: 'virtual-relations', overrideAccess: true, where: {} })
      const post_1 = await nextbase.create({
        collection: 'posts',
        data: { title: 'Dan' },
        overrideAccess: true,
      })
      const post_2 = await nextbase.create({
        collection: 'posts',
        data: { title: 'Mr.Dan' },
        overrideAccess: true,
      })

      const doc_1 = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post_1.id },
        depth: 0,
        overrideAccess: true,
      })
      const doc_2 = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post_2.id },
        depth: 0,
        overrideAccess: true,
      })

      const { docs: ascDocs } = await nextbase.find({
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
        sort: 'postTitle',
      })

      expect(ascDocs[0]?.id).toBe(doc_1.id)

      expect(ascDocs[1]?.id).toBe(doc_2.id)

      const { docs: descDocs } = await nextbase.find({
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
        sort: '-postTitle',
      })

      expect(descDocs[1]?.id).toBe(doc_1.id)

      expect(descDocs[0]?.id).toBe(doc_2.id)
    })

    test('should allow virtual field 2x deep', async ({ nextbase }) => {
      const category = await nextbase.create({
        collection: 'categories',
        data: { title: '1-category' },
        overrideAccess: true,
      })
      const post = await nextbase.create({
        collection: 'posts',
        data: { category: category.id, title: '1-post' },
        overrideAccess: true,
      })
      const doc = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post.id },
        overrideAccess: true,
      })
      expect(doc.postCategoryTitle).toBe('1-category')
    })

    test('should not break when using select 2x deep', async ({ nextbase }) => {
      const category = await nextbase.create({
        collection: 'categories',
        data: { title: '3-category' },
        overrideAccess: true,
      })
      const post = await nextbase.create({
        collection: 'posts',
        data: { category: category.id, title: '3-post' },
        overrideAccess: true,
      })
      const doc = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post.id },
        overrideAccess: true,
      })

      const docWithSelect = await nextbase.findByID({
        id: doc.id,
        collection: 'virtual-relations',
        depth: 0,
        overrideAccess: true,
        select: { postCategoryTitle: true },
      })
      expect(docWithSelect.postCategoryTitle).toBe('3-category')
    })

    test('should allow to query by virtual field 2x deep', async ({ nextbase }) => {
      const category = await nextbase.create({
        collection: 'categories',
        data: { title: '2-category' },
        overrideAccess: true,
      })
      const post = await nextbase.create({
        collection: 'posts',
        data: { category: category.id, title: '2-post' },
        overrideAccess: true,
      })
      const doc = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post.id },
        overrideAccess: true,
      })
      const found = await nextbase.find({
        collection: 'virtual-relations',
        overrideAccess: true,
        where: { postCategoryTitle: { equals: '2-category' } },
      })
      expect(found.docs).toHaveLength(1)
      expect(found.docs[0].id).toBe(doc.id)
    })

    test('should allow to query by virtual field 2x deep with draft:true', async ({ nextbase }) => {
      await nextbase.delete({ collection: 'virtual-relations', overrideAccess: true, where: {} })
      const category = await nextbase.create({
        collection: 'categories',
        data: { title: '3-category' },
        overrideAccess: true,
      })
      const post = await nextbase.create({
        collection: 'posts',
        data: { category: category.id, title: '3-post' },
        overrideAccess: true,
      })
      const doc = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post.id },
        overrideAccess: true,
      })
      const found = await nextbase.find({
        collection: 'virtual-relations',
        draft: true,
        overrideAccess: true,
        where: { postCategoryTitle: { equals: '3-category' } },
      })
      expect(found.docs).toHaveLength(1)
      expect(found.docs[0].id).toBe(doc.id)
    })

    test('should allow referenced virtual field in globals', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: { title: 'post' },
        overrideAccess: true,
      })
      const globalData = await nextbase.updateGlobal({
        slug: 'virtual-relation-global',
        data: { post: post.id },
        depth: 0,
        overrideAccess: true,
      })
      expect(globalData.postTitle).toBe('post')
    })

    test('should allow referenced virtual field in collection update response', async ({
      nextbase,
    }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: { title: 'post-updated' },
        overrideAccess: true,
      })
      const doc = await nextbase.create({
        collection: 'virtual-relations',
        data: {},
        depth: 0,
        overrideAccess: true,
      })

      const updated = await nextbase.update({
        id: doc.id,
        collection: 'virtual-relations',
        data: { post: post.id },
        depth: 0,
        overrideAccess: true,
      })

      expect(updated.postTitle).toBe('post-updated')
    })

    test('should allow to sort by a virtual field with a reference to an ID', async ({
      nextbase,
    }) => {
      await nextbase.delete({ collection: 'virtual-relations', overrideAccess: true, where: {} })
      const category_1 = await nextbase.create({
        collection: 'categories-custom-id',
        data: { id: 1 },
        overrideAccess: true,
      })
      const category_2 = await nextbase.create({
        collection: 'categories-custom-id',
        data: { id: 2 },
        overrideAccess: true,
      })
      const post_1 = await nextbase.create({
        collection: 'posts',
        data: { categoryCustomID: category_1.id, title: 'p-1' },
        overrideAccess: true,
      })
      const post_2 = await nextbase.create({
        collection: 'posts',
        data: { categoryCustomID: category_2.id, title: 'p-2' },
        overrideAccess: true,
      })
      const virtual_1 = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post_1.id },
        overrideAccess: true,
      })
      const virtual_2 = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post_2.id },
        overrideAccess: true,
      })

      const res = (
        await nextbase.find({
          collection: 'virtual-relations',
          overrideAccess: true,
          sort: 'postCategoryCustomID',
        })
      ).docs
      expect(res[0].id).toBe(virtual_1.id)
      expect(res[1].id).toBe(virtual_2.id)

      const res2 = (
        await nextbase.find({
          collection: 'virtual-relations',
          overrideAccess: true,
          sort: '-postCategoryCustomID',
        })
      ).docs
      expect(res2[1].id).toBe(virtual_1.id)
      expect(res2[0].id).toBe(virtual_2.id)
    })

    test('should allow to sort by a virtual field with a refence, Local / GraphQL', async ({
      nextbase,
      restClient,
    }) => {
      // The `migrate:fresh` test earlier in this file drops the entire database, which removes
      // the admin user backing the REST client's session. Re-authenticate so the GraphQL request
      // below has a logged-in user for the field-level access checks the sort validation performs.
      const { docs: existingUsers } = await nextbase.find({
        collection: 'users',
        limit: 1,
        overrideAccess: true,
        where: { email: { equals: devUser.email } },
      })
      if (existingUsers.length === 0) {
        await nextbase.create({ collection: 'users', data: devUser, overrideAccess: true })
      }
      await restClient.login({ slug: 'users', credentials: devUser })

      const post_1 = await nextbase.create({
        collection: 'posts',
        data: { title: 'A' },
        overrideAccess: true,
      })
      const post_2 = await nextbase.create({
        collection: 'posts',
        data: { title: 'B' },
        overrideAccess: true,
      })
      const doc_1 = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post_1 },
        overrideAccess: true,
      })
      const doc_2 = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post_2 },
        overrideAccess: true,
      })

      const queryDesc = `query {
        VirtualRelations(
          where: {OR: [{ id: { equals: ${JSON.stringify(doc_1.id)} } }, { id: { equals: ${JSON.stringify(doc_2.id)} } }],
        }, sort: "-postTitle") {
          docs {
            id
          }
        }
      }`

      const {
        data: {
          VirtualRelations: { docs: graphqlDesc },
        },
      } = await restClient
        .GRAPHQL_POST({ body: JSON.stringify({ query: queryDesc }) })
        .then((res) => res.json())

      const { docs: localDesc } = await nextbase.find({
        collection: 'virtual-relations',
        overrideAccess: true,
        sort: '-postTitle',
        where: { id: { in: [doc_1.id, doc_2.id] } },
      })

      expect(graphqlDesc[0].id).toBe(doc_2.id)
      expect(graphqlDesc[1].id).toBe(doc_1.id)
      expect(localDesc[0].id).toBe(doc_2.id)
      expect(localDesc[1].id).toBe(doc_1.id)

      const queryAsc = `query {
        VirtualRelations(
          where: {OR: [{ id: { equals: ${JSON.stringify(doc_1.id)} } }, { id: { equals: ${JSON.stringify(doc_2.id)} } }],
        }, sort: "postTitle") {
          docs {
            id
          }
        }
      }`

      const {
        data: {
          VirtualRelations: { docs: graphqlAsc },
        },
      } = await restClient
        .GRAPHQL_POST({ body: JSON.stringify({ query: queryAsc }) })
        .then((res) => res.json())

      const { docs: localAsc } = await nextbase.find({
        collection: 'virtual-relations',
        overrideAccess: true,
        sort: 'postTitle',
        where: { id: { in: [doc_1.id, doc_2.id] } },
      })

      expect(graphqlAsc[1].id).toBe(doc_2.id)
      expect(graphqlAsc[0].id).toBe(doc_1.id)
      expect(localAsc[1].id).toBe(doc_2.id)
      expect(localAsc[0].id).toBe(doc_1.id)
    })

    test('should allow to sort by a virtual field without error', async ({ nextbase }) => {
      await nextbase.delete({ collection: fieldsPersistanceSlug, overrideAccess: true, where: {} })
      await nextbase.create({
        collection: fieldsPersistanceSlug,
        data: {},
        overrideAccess: true,
      })
      const { docs } = await nextbase.find({
        collection: fieldsPersistanceSlug,
        overrideAccess: true,
        sort: '-textHooked',
      })
      expect(docs).toHaveLength(1)
    })

    test('should automatically add hasMany: true to a virtual field that references a hasMany relationship', ({
      nextbase,
    }) => {
      const field = nextbase.collections['virtual-relations'].config.fields.find(
        (each) => 'name' in each && each.name === 'postsTitles',
      )!

      expect('hasMany' in field && field.hasMany).toBe(true)
    })

    test('should the value populate with hasMany: true relationship field', async ({ nextbase }) => {
      await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })
      await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
      await nextbase.delete({ collection: 'virtual-relations', overrideAccess: true, where: {} })

      const post1 = await nextbase.create({
        collection: 'posts',
        data: { title: 'post 1' },
        overrideAccess: true,
      })
      const post2 = await nextbase.create({
        collection: 'posts',
        data: { title: 'post 2' },
        overrideAccess: true,
      })

      const res = await nextbase.create({
        collection: 'virtual-relations',
        data: { posts: [post1.id, post2.id] },
        depth: 0,
        overrideAccess: true,
      })
      expect(res.postsTitles).toEqual(['post 1', 'post 2'])
    })

    test('should the value populate with nested hasMany: true relationship field', async ({
      nextbase,
    }) => {
      await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })
      await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
      await nextbase.delete({ collection: 'virtual-relations', overrideAccess: true, where: {} })

      const category_1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'category 1' },
        overrideAccess: true,
      })
      const category_2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'category 2' },
        overrideAccess: true,
      })
      const post1 = await nextbase.create({
        collection: 'posts',
        data: { categories: [category_1.id, category_2.id], title: 'post 1' },
        overrideAccess: true,
      })

      const res = await nextbase.create({
        collection: 'virtual-relations',
        data: { post: post1.id },
        depth: 0,
        overrideAccess: true,
      })
      expect(res.postCategoriesTitles).toEqual(['category 1', 'category 2'])
    })

    test('should not error when using a virtual linked field in access control of a join target collection', async ({
      nextbase,
    }) => {
      const tenant = await nextbase.create({
        collection: 'virtual-linked-tenants',
        data: { slug: 'my-tenant' },
        overrideAccess: true,
      })

      const project = await nextbase.create({
        collection: 'virtual-linked-projects',
        data: {},
        overrideAccess: true,
      })

      await nextbase.create({
        collection: 'virtual-linked-roles',
        data: { project: project.id, tenant: tenant.id },
        overrideAccess: true,
      })

      const result = await nextbase.find({
        collection: 'virtual-linked-projects',
        overrideAccess: false,
      })

      expect(result.docs).toHaveLength(1)
      expect(result.docs[0]?.id).toBe(project.id)
    })
  })

  test('should convert numbers to text', async ({ nextbase }) => {
    const result = await nextbase.create({
      collection: postsSlug,
      data: {
        title: 'testing',
        // @ts-expect-error hardcoding a number and expecting that it will convert to string
        text: 1,
      },
      overrideAccess: true,
    })

    expect(result.text).toStrictEqual('1')
  })

  test('should convert strings to numbers in hasMany number fields', async ({ nextbase }) => {
    const result = await nextbase.create({
      collection: postsSlug,
      data: {
        title: 'testing-numbers-hasMany',
        // @ts-expect-error passing strings when numbers are expected
        numbersHasMany: ['10', '20', '30'],
      },
      overrideAccess: true,
    })

    expect(result.numbersHasMany).toEqual([10, 20, 30])
  })

  test('should store and retrieve date fields as ISO strings', async ({ nextbase }) => {
    const testDate = new Date('2024-01-15T10:30:00.000Z')

    const result = await nextbase.create({
      collection: postsSlug,
      data: {
        publishDate: testDate,
        title: 'testing-date-field',
      },
      overrideAccess: true,
    })

    // Dates should be stored as ISO strings
    expect(typeof result.publishDate).toBe('string')
    expect(result.publishDate).toBe('2024-01-15T10:30:00.000Z')

    // Reading back should also return ISO string
    const retrieved = await nextbase.findByID({
      id: result.id,
      collection: postsSlug,
      overrideAccess: true,
    })

    expect(typeof retrieved.publishDate).toBe('string')
    expect(retrieved.publishDate).toBe('2024-01-15T10:30:00.000Z')
  })

  test('should convert Unix timestamps to ISO strings for date fields', async ({ nextbase }) => {
    // Unix timestamp for 2024-01-15T10:30:00.000Z
    const unixTimestamp = 1705314600000

    // Using nextbase.db.create to bypass Nextbase's validation and test adapter coercion
    const result = await nextbase.db.create({
      collection: postsSlug,
      data: {
        publishDate: unixTimestamp,
        title: 'testing-date-coercion',
      },
      req: {},
    })

    // Should be converted to ISO string
    expect(typeof result.publishDate).toBe('string')
    expect(result.publishDate).toBe('2024-01-15T10:30:00.000Z')
  })

  test('should not allow to query by a field with `virtual: true`', async ({ nextbase }) => {
    await expect(
      nextbase.find({
        collection: 'fields-persistance',
        overrideAccess: true,
        where: { text: { equals: 'asd' } },
      }),
    ).rejects.toThrow(QueryError)
  })

  test('should not allow document creation with relationship data to an invalid document ID', async ({
    nextbase,
  }) => {
    let invalidDoc

    // mongo requires ObjectId, postgres UUID and content-api number (wrong type for text ID)
    const invalidId = nextbase.db.name === 'content_api' ? 1 : 'not-real-id'

    try {
      invalidDoc = await nextbase.create({
        collection: 'relation-b',
        data: { relationship: invalidId, title: 'invalid' },
        overrideAccess: true,
      })
    } catch (error) {
      // instanceof checks don't work with libsql
      expect(error).toBeTruthy()
    }

    expect(invalidDoc).toBeUndefined()

    const relationBDocs = await nextbase.find({
      collection: 'relation-b',
      overrideAccess: true,
    })

    expect(relationBDocs.docs).toHaveLength(0)
  })

  test('should upsert', async ({ nextbase }) => {
    const postShouldCreated = await nextbase.db.upsert({
      collection: postsSlug,
      data: {
        title: 'some-title-here',
      },
      req: {},
      where: {
        title: {
          equals: 'some-title-here',
        },
      },
    })

    expect(postShouldCreated).toBeTruthy()

    const postShouldUpdated = await nextbase.db.upsert({
      collection: postsSlug,
      data: {
        title: 'some-title-here',
      },
      req: {},
      where: {
        title: {
          equals: 'some-title-here',
        },
      },
    })

    // Should stay the same ID
    expect(postShouldCreated.id).toBe(postShouldUpdated.id)
  })

  test('should set createdAt when upsert inserts and keep it on later upserts', async ({
    nextbase,
  }) => {
    const upsertTitle = `upsert-created-at-${randomUUID()}`

    const inserted = await nextbase.db.upsert({
      collection: postsSlug,
      data: { title: upsertTitle },
      req: {},
      where: { title: { equals: upsertTitle } },
    })

    expect(inserted.createdAt).toBeTruthy()

    // Make sure a second write would get a different timestamp
    await new Promise((resolve) => setTimeout(resolve, 2))

    const updated = await nextbase.db.upsert({
      collection: postsSlug,
      data: { title: upsertTitle },
      req: {},
      where: { title: { equals: upsertTitle } },
    })

    expect(updated.id).toBe(inserted.id)
    expect(updated.createdAt).toBe(inserted.createdAt)
    expect(updated.updatedAt).not.toBe(inserted.updatedAt)

    const insertedWithoutReturning = `upsert-created-at-no-returning-${randomUUID()}`

    await nextbase.db.upsert({
      collection: postsSlug,
      data: { title: insertedWithoutReturning },
      req: {},
      returning: false,
      where: { title: { equals: insertedWithoutReturning } },
    })

    const found = await nextbase.db.findOne<Post>({
      collection: postsSlug,
      req: {},
      where: { title: { equals: insertedWithoutReturning } },
    })

    expect(found?.createdAt).toBeTruthy()
  })

  test.options(
    'should keep raw update operators when upsert matches a document',
    { db: 'mongo' },
    async ({ nextbase }) => {
      const upsertTitle = `upsert-raw-operators-${randomUUID()}`

      const post = await nextbase.create({
        collection: postsSlug,
        data: { number: 1, title: upsertTitle },
        overrideAccess: true,
      })

      for (const returning of [false, true]) {
        await nextbase.db.upsert({
          collection: postsSlug,
          data: { $inc: { number: 1 } },
          req: {},
          returning,
          where: { title: { equals: upsertTitle } },
        })
      }

      const found = await nextbase.findByID({
        id: post.id,
        collection: postsSlug,
        overrideAccess: true,
      })

      expect(found.number).toBe(3)
    },
  )

  test.options(
    'should keep a createdAt written by a raw operator on upsert',
    { db: 'mongo' },
    async ({ nextbase }) => {
      const upsertTitle = `upsert-raw-created-at-${randomUUID()}`
      const createdAt = '2020-01-01T00:00:00.000Z'

      // The first upsert inserts the document and the second one matches it
      for (const returning of [false, true]) {
        await nextbase.db.upsert({
          collection: postsSlug,
          data: { $set: { createdAt, title: upsertTitle } },
          req: {},
          returning,
          where: { title: { equals: upsertTitle } },
        })
      }

      const { docs } = await nextbase.find({
        collection: postsSlug,
        overrideAccess: true,
        where: { title: { equals: upsertTitle } },
      })

      expect(docs).toHaveLength(1)
      expect(docs[0]?.createdAt).toBe(createdAt)
    },
  )

  test.options(
    'should generate createdAt when a raw operator sets it to undefined',
    { db: 'mongo' },
    async ({ nextbase }) => {
      const titles: string[] = []

      try {
        for (const operator of ['$set', '$setOnInsert'] as const) {
          for (const returning of [false, true]) {
            const title = `upsert-undefined-created-at-${randomUUID()}`
            titles.push(title)

            await nextbase.db.upsert({
              collection: postsSlug,
              data: { [operator]: { createdAt: undefined }, title },
              req: {},
              returning,
              where: { title: { equals: title } },
            })

            const found = await nextbase.db.findOne<Post>({
              collection: postsSlug,
              req: {},
              where: { title: { equals: title } },
            })

            expect(found?.createdAt).toBeTruthy()
            expect(found?.createdAt).toBe(found?.updatedAt)
          }
        }
      } finally {
        await nextbase.delete({
          collection: postsSlug,
          overrideAccess: true,
          where: { title: { in: titles } },
        })
      }
    },
  )

  test('should apply default values on upsert insert but not on update', async ({ nextbase }) => {
    // TODO: remove this as soon as It's fixed in the other database adapters
    if (nextbase.db.name !== 'mongoose') {
      return
    }
    // First upsert (INSERT): should apply defaults
    const inserted = await nextbase.db.upsert({
      collection: defaultValuesSlug,
      data: {
        title: 'upsert-test',
        // Don't pass defaultValue field - should be auto-applied
      },
      req: {},
      where: {
        title: {
          equals: 'upsert-test',
        },
      },
    })

    // Defaults should be applied on insert
    expect(inserted.defaultValue).toBe('default value from database')
    expect(inserted.select).toBe('default')
    expect(inserted.point).toStrictEqual({ type: 'Point', coordinates: [10, 20] })

    // Second upsert (UPDATE): should NOT overwrite existing values with defaults
    const updated = await nextbase.db.upsert({
      collection: defaultValuesSlug,
      data: {
        defaultValue: 'custom value', // Explicitly set a different value
        select: 'option0', // Change from default
        title: 'upsert-test',
      },
      req: {},
      where: {
        title: {
          equals: 'upsert-test',
        },
      },
    })

    // Should stay the same ID
    expect(inserted.id).toBe(updated.id)

    // Custom values should be preserved, not overwritten with defaults
    expect(updated.defaultValue).toBe('custom value')
    expect(updated.select).toBe('option0')
    expect(updated.point).toStrictEqual({ type: 'Point', coordinates: [10, 20] })

    // Third upsert (UPDATE) with partial data: should NOT apply defaults to missing fields
    const partialUpdate = await nextbase.db.upsert({
      collection: defaultValuesSlug,
      data: {
        title: 'upsert-test-updated',
        // Don't pass defaultValue or select - should NOT reset to defaults
      },
      req: {},
      where: {
        title: {
          equals: 'upsert-test',
        },
      },
    })

    // Should stay the same ID
    expect(inserted.id).toBe(partialUpdate.id)

    // Previous values should be preserved (not reset to defaults)
    expect(partialUpdate.defaultValue).toBe('custom value')
    expect(partialUpdate.select).toBe('option0')
    expect(partialUpdate.title).toBe('upsert-test-updated')
  })

  test('should enforce unique ids on db level even after delete', async ({ nextbase }) => {
    const { id } = await nextbase.create({
      collection: postsSlug,
      data: { title: 'ASD' },
      overrideAccess: true,
    })
    await nextbase.delete({ id, collection: postsSlug, overrideAccess: true })
    const { id: id_2 } = await nextbase.create({
      collection: postsSlug,
      data: { title: 'ASD' },
      overrideAccess: true,
    })
    expect(id_2).not.toBe(id)
  })

  test('nextbase.db.createGlobal should have globalType, updatedAt, createdAt fields', async ({
    nextbase,
  }) => {
    const timestamp = Date.now()
    let result = (await nextbase.db.createGlobal({
      slug: 'global-2',
      data: { text: 'this is global-2' },
    })) as { globalType: string } & Global2

    expect(result.text).toBe('this is global-2')
    expect(result.globalType).toBe('global-2')
    expect(timestamp).toBeLessThanOrEqual(new Date(result.createdAt as string).getTime())
    expect(timestamp).toBeLessThanOrEqual(new Date(result.updatedAt as string).getTime())

    const createdAt = new Date(result.createdAt as string).getTime()

    await new Promise((resolve) => setTimeout(resolve, 2))

    result = (await nextbase.db.updateGlobal({
      slug: 'global-2',
      data: { text: 'this is global-2 but updated' },
    })) as { globalType: string } & Global2

    expect(result.text).toBe('this is global-2 but updated')
    expect(result.globalType).toBe('global-2')
    expect(createdAt).toEqual(new Date(result.createdAt as string).getTime())
    expect(createdAt).toBeLessThan(new Date(result.updatedAt as string).getTime())
  })

  test('nextbase.updateGlobal should have globalType, updatedAt, createdAt fields', async ({
    nextbase,
  }) => {
    const timestamp = Date.now()
    let result = (await nextbase.updateGlobal({
      slug: 'global-3',
      data: { text: 'this is global-3' },
      overrideAccess: true,
    })) as { globalType: string } & Global2

    expect(result.text).toBe('this is global-3')
    expect(result.globalType).toBe('global-3')
    expect(timestamp).toBeLessThanOrEqual(new Date(result.createdAt as string).getTime())
    expect(timestamp).toBeLessThanOrEqual(new Date(result.updatedAt as string).getTime())

    const createdAt = new Date(result.createdAt as string).getTime()

    await new Promise((resolve) => setTimeout(resolve, 2))

    result = (await nextbase.updateGlobal({
      slug: 'global-3',
      data: { text: 'this is global-3 but updated' },
      overrideAccess: true,
    })) as { globalType: string } & Global2

    expect(result.text).toBe('this is global-3 but updated')
    expect(result.globalType).toBe('global-3')
    expect(createdAt).toEqual(new Date(result.createdAt as string).getTime())
    expect(createdAt).toBeLessThan(new Date(result.updatedAt as string).getTime())
  })

  test('should keep path conditions alongside and and or groups in the same where object', async ({
    nextbase,
  }) => {
    const category = await nextbase.create({
      collection: 'categories',
      data: { title: 'grouped' },
      overrideAccess: true,
    })

    const docA = await nextbase.create({
      collection: postsSlug,
      data: { title: 'group a' },
      overrideAccess: true,
    })
    const docB = await nextbase.create({
      collection: postsSlug,
      data: { title: 'group b' },
      overrideAccess: true,
    })
    const docC = await nextbase.create({
      collection: postsSlug,
      data: { category: category.id, title: 'group c' },
      overrideAccess: true,
    })

    const findIDs = async (where: Where) =>
      (
        await nextbase.find({ collection: postsSlug, overrideAccess: true, sort: 'title', where })
      ).docs.map(({ id }) => id)

    const likeThenAnd = await findIDs({
      title: { like: 'group a' },
      and: [{ id: { in: [docA.id, docC.id] } }],
    })

    const existsThenOr = await findIDs({
      category: { exists: false },
      or: [{ id: { equals: docA.id } }, { id: { equals: docC.id } }],
    })

    const orThenExists = await findIDs({
      or: [{ id: { equals: docA.id } }, { id: { equals: docB.id } }, { id: { equals: docC.id } }],
      category: { exists: false },
    })

    expect(likeThenAnd).toStrictEqual([docA.id])
    expect(existsThenOr).toStrictEqual([docA.id])
    expect(orThenExists).toStrictEqual([docA.id, docB.id])

    await nextbase.delete({
      collection: postsSlug,
      overrideAccess: true,
      where: { id: { in: [docA.id, docB.id, docC.id] } },
    })
    await nextbase.delete({ id: category.id, collection: 'categories', overrideAccess: true })
  })

  test('should group where conditions with AND', async ({ nextbase }) => {
    // create 2 docs
    await nextbase.create({
      collection: postsSlug,
      data: {
        title: 'post 1',
      },
      overrideAccess: true,
    })

    const doc2 = await nextbase.create({
      collection: postsSlug,
      data: {
        title: 'post 2',
      },
      overrideAccess: true,
    })

    const query1 = await nextbase.find({
      collection: postsSlug,
      overrideAccess: true,
      where: {
        id: {
          // where order, `in` last
          in: [doc2.id],
          not_in: [],
        },
      },
    })

    const query2 = await nextbase.find({
      collection: postsSlug,
      overrideAccess: true,
      where: {
        id: {
          // where order, `in` first
          in: [doc2.id],
          not_in: [],
        },
      },
    })

    const query3 = await nextbase.find({
      collection: postsSlug,
      overrideAccess: true,
      where: {
        and: [
          {
            id: {
              in: [doc2.id],
              not_in: [],
            },
          },
        ],
      },
    })

    expect(query1.totalDocs).toEqual(1)
    expect(query2.totalDocs).toEqual(1)
    expect(query3.totalDocs).toEqual(1)
  })

  test('should apply both and and or groups in the same where object', async ({ nextbase }) => {
    const [docA, docB, docC] = await Promise.all(
      ['group a', 'group b', 'group c'].map((title) =>
        nextbase.create({ collection: postsSlug, data: { title }, overrideAccess: true }),
      ),
    )

    const andGroup: Where[] = [{ id: { in: [docA.id, docB.id] } }]
    const orGroup: Where[] = [{ title: { equals: 'group b' } }, { title: { equals: 'group c' } }]

    const andFirst = await nextbase.find({
      collection: postsSlug,
      overrideAccess: true,
      where: { and: andGroup, or: orGroup },
    })

    const orFirst = await nextbase.find({
      collection: postsSlug,
      overrideAccess: true,
      where: { or: orGroup, and: andGroup },
    })

    expect(andFirst.docs.map(({ id }) => id)).toStrictEqual([docB.id])
    expect(orFirst.docs.map(({ id }) => id)).toStrictEqual([docB.id])

    await nextbase.delete({
      collection: postsSlug,
      overrideAccess: true,
      where: { id: { in: [docA.id, docB.id, docC.id] } },
    })
  })

  test('db.deleteOne should not fail if query does not resolve to any document', async ({
    nextbase,
  }) => {
    await expect(
      nextbase.db.deleteOne({
        collection: 'posts',
        returning: false,
        where: { title: { equals: 'some random title' } },
      }),
    ).resolves.toBeNull()
  })

  test('mongodb additional keys stripping', async ({ nextbase }) => {
    if (nextbase.db.name !== 'mongoose') {
      return
    }

    const arrItemID = randomUUID()
    const res = await nextbase.db.collections[postsSlug]?.collection.insertOne({
      arrayWithIDs: [
        {
          id: arrItemID,
          additionalKeyInArray: 'true',
          text: 'existing key',
        },
      ],
      SECRET_FIELD: 'secret data',
    })

    let nextbaseRes: any = await nextbase.findByID({
      id: res!.insertedId.toHexString(),
      collection: postsSlug,
      overrideAccess: true,
    })

    expect(nextbaseRes.id).toBe(res!.insertedId.toHexString())
    expect(nextbaseRes['SECRET_FIELD']).toBeUndefined()
    expect(nextbaseRes.arrayWithIDs).toBeDefined()
    expect(nextbaseRes.arrayWithIDs[0].id).toBe(arrItemID)
    expect(nextbaseRes.arrayWithIDs[0].text).toBe('existing key')
    expect(nextbaseRes.arrayWithIDs[0].additionalKeyInArray).toBeUndefined()

    // But allows when allowAdditionaKeys is true
    nextbase.db.allowAdditionalKeys = true

    nextbaseRes = await nextbase.findByID({
      id: res!.insertedId.toHexString(),
      collection: postsSlug,
      overrideAccess: true,
    })

    expect(nextbaseRes.id).toBe(res!.insertedId.toHexString())
    expect(nextbaseRes['SECRET_FIELD']).toBe('secret data')
    expect(nextbaseRes.arrayWithIDs[0].additionalKeyInArray).toBe('true')

    nextbase.db.allowAdditionalKeys = false
  })

  test('should not crash when the version field is not selected', async ({ nextbase }) => {
    const customID = await nextbase.create({
      collection: 'custom-ids',
      data: {},
      overrideAccess: true,
    })
    const res = await nextbase.db.queryDrafts({
      collection: 'custom-ids',
      select: { parent: true },
      where: { parent: { equals: customID.id } },
    })

    expect(res.docs[0].id).toBe(customID.id)
  })

  test('deep nested arrays', async ({ nextbase }) => {
    await nextbase.updateGlobal({
      slug: 'header',
      data: { itemsLvl1: [{ itemsLvl2: [{ itemsLvl3: [{ itemsLvl4: [{ label: 'label' }] }] }] }] },
      overrideAccess: true,
    })

    const header = await nextbase.findGlobal({ slug: 'header', overrideAccess: true })

    expect(header.itemsLvl1[0]?.itemsLvl2[0]?.itemsLvl3[0]?.itemsLvl4[0]?.label).toBe('label')
  })

  test('should count with a query that contains subqueries', async ({ nextbase }) => {
    const category = await nextbase.create({
      collection: 'categories',
      data: { title: 'new-category' },
      overrideAccess: true,
    })
    const post = await nextbase.create({
      collection: 'posts',
      data: { category: category.id, title: 'new-post' },
      overrideAccess: true,
    })

    const result_1 = await nextbase.count({
      collection: 'posts',
      overrideAccess: true,
      where: {
        'category.title': {
          equals: 'new-category',
        },
      },
    })

    expect(result_1.totalDocs).toBe(1)

    const result_2 = await nextbase.count({
      collection: 'posts',
      overrideAccess: true,
      where: {
        'category.title': {
          equals: 'non-existing-category',
        },
      },
    })

    expect(result_2.totalDocs).toBe(0)
  })

  test('can have localized and non localized blocks', async ({ nextbase }) => {
    const res = await nextbase.create({
      collection: 'blocks-docs',
      data: {
        testBlocks: [{ blockType: 'cta', text: 'text' }],
        testBlocksLocalized: [{ blockType: 'cta', text: 'text-localized' }],
      },
      overrideAccess: true,
    })

    expect(res.testBlocks[0]?.text).toBe('text')
    expect(res.testBlocksLocalized[0]?.text).toBe('text-localized')
  })

  test('should support in with null', async ({ nextbase }) => {
    await nextbase.delete({ collection: 'posts', overrideAccess: true, where: {} })
    const post_1 = await nextbase.create({
      collection: 'posts',
      data: { text: 'text-1', title: 'a' },
      overrideAccess: true,
    })
    const post_2 = await nextbase.create({
      collection: 'posts',
      data: { text: 'text-2', title: 'a' },
      overrideAccess: true,
    })
    const post_3 = await nextbase.create({
      collection: 'posts',
      data: { text: 'text-3', title: 'a' },
      overrideAccess: true,
    })
    const post_null = await nextbase.create({
      collection: 'posts',
      data: { text: null, title: 'a' },
      overrideAccess: true,
    })

    const { docs } = await nextbase.find({
      collection: 'posts',
      overrideAccess: true,
      where: { text: { in: ['text-1', 'text-3', null] } },
    })
    expect(docs).toHaveLength(3)
    expect(docs[0].id).toBe(post_null.id)
    expect(docs[1].id).toBe(post_3.id)
    expect(docs[2].id).toBe(post_1.id)
  })

  test('should throw specific unique contraint errors', async ({ nextbase }) => {
    await nextbase.create({
      collection: 'unique-fields',
      data: {
        slugField: 'unique-text',
      },
      overrideAccess: true,
    })

    try {
      await nextbase.create({
        collection: 'unique-fields',
        data: {
          slugField: 'unique-text',
        },
        overrideAccess: true,
      })
    } catch (e) {
      const error = e as ValidationError
      expect(error.message).toEqual('The following field is invalid: slugField')
      expect(error.data.collection).toEqual('unique-fields')
    }
  })

  test('should throw unique constraint errors in optimized update path', async ({ nextbase }) => {
    await nextbase.create({
      collection: 'unique-fields',
      data: {
        slugField: 'optimized-unique-1',
      },
      overrideAccess: true,
    })

    const doc2 = await nextbase.create({
      collection: 'unique-fields',
      data: {
        slugField: 'optimized-unique-2',
      },
      overrideAccess: true,
    })

    // This update goes through the optimized path (shouldUseOptimizedUpsertRow) in db-drizzle
    // because it's a simple field update with an existing ID
    try {
      await nextbase.update({
        id: doc2.id,
        collection: 'unique-fields',
        data: {
          slugField: 'optimized-unique-1', // Try to set to doc1's unique value
        },
        overrideAccess: true,
      })
    } catch (e) {
      const error = e as ValidationError
      expect(error.message).toEqual('The following field is invalid: slugField')
      expect(error.data.collection).toEqual('unique-fields')
    }
  })

  test('should use optimized updateOne', async ({ nextbase }) => {
    const post = await nextbase.create({
      collection: 'posts',
      data: {
        arrayWithIDs: [{ text: 'some text' }],
        group: { text: 'in group' },
        tab: { text: 'in tab' },
        text: 'other text (should not be nuked)',
        title: 'hello',
      },
      overrideAccess: true,
    })
    const res = (await nextbase.db.updateOne({
      collection: 'posts',
      data: {
        group: { text: 'in group updated' },
        tab: { text: 'in tab updated' },
        title: 'hello updated',
      },
      where: { id: { equals: post.id } },
    })) as unknown as DataFromCollectionSlug<'posts'>

    expect(res.title).toBe('hello updated')
    expect(res.text).toBe('other text (should not be nuked)')
    expect(res.group?.text).toBe('in group updated')
    expect(res.tab?.text).toBe('in tab updated')
    expect(res.arrayWithIDs).toHaveLength(1)
    expect(res.arrayWithIDs?.[0]?.text).toBe('some text')
  })

  test('should use optimized updateMany', async ({ nextbase }) => {
    const post1 = await nextbase.create({
      collection: 'posts',
      data: {
        arrayWithIDs: [{ text: 'some text' }],
        group: { text: 'in group' },
        tab: { text: 'in tab' },
        text: 'other text (should not be nuked)',
        title: 'hello',
      },
      overrideAccess: true,
    })
    const post2 = await nextbase.create({
      collection: 'posts',
      data: {
        arrayWithIDs: [{ text: 'some text' }],
        group: { text: 'in group' },
        tab: { text: 'in tab' },
        text: 'other text 2 (should not be nuked)',
        title: 'hello',
      },
      overrideAccess: true,
    })

    const res = (await nextbase.db.updateMany({
      collection: 'posts',
      data: {
        group: { text: 'in group updated' },
        tab: { text: 'in tab updated' },
        title: 'hello updated',
      },
      where: { id: { in: [post1.id, post2.id] } },
    })) as unknown as Array<DataFromCollectionSlug<'posts'>>

    expect(res).toHaveLength(2)
    const resPost1 = res?.find((r) => r.id === post1.id)
    const resPost2 = res?.find((r) => r.id === post2.id)
    expect(resPost1?.text).toBe('other text (should not be nuked)')
    expect(resPost2?.text).toBe('other text 2 (should not be nuked)')

    for (const post of res) {
      expect(post.title).toBe('hello updated')
      expect(post.group?.text).toBe('in group updated')
      expect(post.tab?.text).toBe('in tab updated')
      expect(post.arrayWithIDs).toHaveLength(1)
      expect(post.arrayWithIDs?.[0]?.text).toBe('some text')
    }
  })

  test('should allow creating docs with nextbase.db.create with custom ID', async ({ nextbase }) => {
    if (nextbase.db.name === 'mongoose') {
      const customId = new mongoose.Types.ObjectId().toHexString()
      const res = await nextbase.db.create({
        collection: 'simple',
        customID: customId,
        data: {
          text: 'Test with custom ID',
        },
      })

      expect(res.id).toBe(customId)
    } else {
      const id = nextbase.db.defaultIDType === 'text' ? randomUUID() : 95231
      const res = await nextbase.db.create({
        collection: 'simple',
        customID: id,
        data: {
          text: 'Test with custom ID',
        },
      })

      expect(res.id).toBe(id)
    }
  })

  test('should allow to query like by ID with draft: true', async ({ nextbase }) => {
    const category = await nextbase.create({
      collection: 'categories',
      data: { title: 'category123' },
      overrideAccess: true,
    })
    const res = await nextbase.find({
      collection: 'categories',
      draft: true,
      overrideAccess: true,
      where: { id: { like: typeof category.id === 'number' ? `${category.id}` : category.id } },
    })
    expect(res.docs).toHaveLength(1)
    expect(res.docs[0].id).toBe(category.id)
  })

  test('should allow incremental number update', async ({ nextbase }) => {
    const post = await nextbase.create({
      collection: 'posts',
      data: { number: 1, title: 'post' },
      overrideAccess: true,
    })

    const res = (await nextbase.db.updateOne({
      collection: 'posts',
      data: {
        number: {
          $inc: 10,
        },
      },
      where: { id: { equals: post.id } },
    })) as unknown as Post

    expect(res.number).toBe(11)

    const res2 = (await nextbase.db.updateOne({
      collection: 'posts',
      data: {
        number: {
          $inc: -3,
        },
      },
      where: { id: { equals: post.id } },
    })) as unknown as Post

    expect(res2.number).toBe(8)
  })

  test.describe('array $push', () => {
    test('should allow atomic array updates and $inc', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          arrayWithIDs: [
            {
              text: 'some text',
            },
          ],
          number: 10,
          title: 'post',
        },
        overrideAccess: true,
      })

      const res = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          arrayWithIDs: {
            $push: {
              id: new mongoose.Types.ObjectId().toHexString(),
              text: 'some text 2',
            },
          },
          number: {
            $inc: 5,
          },
        },
      })) as unknown as Post

      expect(res.arrayWithIDs).toHaveLength(2)
      expect(res.arrayWithIDs?.[0]?.text).toBe('some text')
      expect(res.arrayWithIDs?.[1]?.text).toBe('some text 2')
      expect(res.number).toBe(15)
    })

    test('should allow atomic array updates using $push with single value, unlocalized', async ({
      nextbase,
    }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          arrayWithIDs: [
            {
              text: 'some text',
            },
          ],
          title: 'post',
        },
        overrideAccess: true,
      })

      const res = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          arrayWithIDs: {
            $push: {
              id: new mongoose.Types.ObjectId().toHexString(),
              text: 'some text 2',
            },
          },
        },
      })) as unknown as Post

      expect(res.arrayWithIDs).toHaveLength(2)
      expect(res.arrayWithIDs?.[0]?.text).toBe('some text')
      expect(res.arrayWithIDs?.[1]?.text).toBe('some text 2')
    })
    test('should allow atomic array updates using $push with single value, localized field within array', async ({
      nextbase,
    }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          arrayWithIDs: [
            {
              text: 'some text',
              textLocalized: 'Some text localized',
            },
          ],
          title: 'post',
        },
        overrideAccess: true,
      })

      const res = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          // Locales used => no optimized row update => need to pass full data, incuding title
          arrayWithIDs: {
            $push: {
              id: new mongoose.Types.ObjectId().toHexString(),
              text: 'some text 2',
              textLocalized: {
                en: 'Some text 2 localized',
                es: 'Algun texto 2 localizado',
              },
            },
          },
          title: 'post',
        },
      })) as unknown as Post

      expect(res.arrayWithIDs).toHaveLength(2)
      expect(res.arrayWithIDs?.[0]?.text).toBe('some text')
      expect(res.arrayWithIDs?.[0]?.textLocalized).toEqual({
        en: 'Some text localized',
      })
      expect(res.arrayWithIDs?.[1]?.text).toBe('some text 2')
      expect(res.arrayWithIDs?.[1]?.textLocalized).toEqual({
        en: 'Some text 2 localized',
        es: 'Algun texto 2 localizado',
      })
    })

    test.options(
      'should stay within D1 query limits when clearing 49 locales alongside a localized array append',
      { db: (adapter) => adapter === 'd1' },
      async ({ nextbase }) => {
        const post = await nextbase.db.create({ collection: postsSlug, data: { title: 'Append' } })

        try {
          const updated = await nextbase.db.updateOne({
            id: post.id,
            collection: postsSlug,
            data: {
              arrayWithIDsLocalized: {
                en: { $push: { id: '000000000000000000000001', text: 'New' } },
              },
              localizedPolymorphicRelations: Object.fromEntries(
                Array.from({ length: 49 }, (_, i) => [`extra${i}`, []]),
              ),
            },
          })

          expect(updated).toMatchObject({ arrayWithIDsLocalized: { en: [{ text: 'New' }] } })
        } finally {
          await nextbase.db.deleteOne({ collection: postsSlug, where: { id: { equals: post.id } } })
        }
      },
    )

    test('should allow atomic array updates using $push with single value, localized array', async ({
      nextbase,
    }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          arrayWithIDsLocalized: [
            {
              text: 'some text',
            },
          ],
          title: 'post',
        },
        overrideAccess: true,
      })

      const res = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          // Locales used => no optimized row update => need to pass full data, incuding title
          arrayWithIDsLocalized: {
            en: {
              $push: {
                id: new mongoose.Types.ObjectId().toHexString(),
                text: 'some text 2',
              },
            },
            es: {
              $push: {
                id: new mongoose.Types.ObjectId().toHexString(),
                text: 'some text 2 es',
              },
            },
          },
          title: 'post',
        },
      })) as unknown as Post

      expect(res.arrayWithIDsLocalized?.en).toHaveLength(2)
      expect(res.arrayWithIDsLocalized?.en?.[0]?.text).toBe('some text')
      expect(res.arrayWithIDsLocalized?.en?.[1]?.text).toBe('some text 2')

      expect(res.arrayWithIDsLocalized?.es).toHaveLength(1)
      expect(res.arrayWithIDsLocalized?.es?.[0]?.text).toBe('some text 2 es')
    })

    test('should allow atomic array updates using $push with multiple values, unlocalized', async ({
      nextbase,
    }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          arrayWithIDs: [
            {
              text: 'some text',
            },
          ],
          title: 'post',
        },
        overrideAccess: true,
      })

      const res = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          arrayWithIDs: {
            $push: [
              {
                id: new mongoose.Types.ObjectId().toHexString(),
                text: 'some text 2',
              },
              {
                id: new mongoose.Types.ObjectId().toHexString(),
                text: 'some text 3',
              },
            ],
          },
        },
      })) as unknown as Post

      expect(res.arrayWithIDs).toHaveLength(3)
      expect(res.arrayWithIDs?.[0]?.text).toBe('some text')
      expect(res.arrayWithIDs?.[1]?.text).toBe('some text 2')
      expect(res.arrayWithIDs?.[2]?.text).toBe('some text 3')
    })

    test('should allow atomic array updates using $push with multiple values, localized field within array', async ({
      nextbase,
    }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          arrayWithIDs: [
            {
              text: 'some text',
              textLocalized: 'Some text localized',
            },
          ],
          title: 'post',
        },
        overrideAccess: true,
      })

      const res = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          // Locales used => no optimized row update => need to pass full data, incuding title
          arrayWithIDs: {
            $push: [
              {
                id: new mongoose.Types.ObjectId().toHexString(),
                text: 'some text 2',
                textLocalized: {
                  en: 'Some text 2 localized',
                  es: 'Algun texto 2 localizado',
                },
              },
              {
                id: new mongoose.Types.ObjectId().toHexString(),
                text: 'some text 3',
                textLocalized: {
                  en: 'Some text 3 localized',
                  es: 'Algun texto 3 localizado',
                },
              },
            ],
          },
          title: 'post',
        },
      })) as unknown as Post

      expect(res.arrayWithIDs).toHaveLength(3)
      expect(res.arrayWithIDs?.[0]?.text).toBe('some text')
      expect(res.arrayWithIDs?.[1]?.text).toBe('some text 2')
      expect(res.arrayWithIDs?.[2]?.text).toBe('some text 3')

      expect(res.arrayWithIDs?.[0]?.textLocalized).toEqual({
        en: 'Some text localized',
      })
      expect(res.arrayWithIDs?.[1]?.textLocalized).toEqual({
        en: 'Some text 2 localized',
        es: 'Algun texto 2 localizado',
      })
      expect(res.arrayWithIDs?.[2]?.textLocalized).toEqual({
        en: 'Some text 3 localized',
        es: 'Algun texto 3 localizado',
      })
    })

    test('should allow atomic array updates using $push with multiple values, localized array', async ({
      nextbase,
    }) => {
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          arrayWithIDsLocalized: [
            {
              text: 'some text',
            },
          ],
          title: 'post',
        },
        overrideAccess: true,
      })

      const res = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          // Locales used => no optimized row update => need to pass full data, incuding title
          arrayWithIDsLocalized: {
            en: {
              $push: {
                id: new mongoose.Types.ObjectId().toHexString(),
                text: 'some text 2',
              },
            },
            es: {
              $push: [
                {
                  id: new mongoose.Types.ObjectId().toHexString(),
                  text: 'some text 2 es',
                },
                {
                  id: new mongoose.Types.ObjectId().toHexString(),
                  text: 'some text 3 es',
                },
              ],
            },
          },
          title: 'post',
        },
      })) as unknown as any

      expect(res.arrayWithIDsLocalized?.en).toHaveLength(2)
      expect(res.arrayWithIDsLocalized?.en?.[0]?.text).toBe('some text')
      expect(res.arrayWithIDsLocalized?.en?.[1]?.text).toBe('some text 2')

      expect(res.arrayWithIDsLocalized?.es).toHaveLength(2)
      expect(res.arrayWithIDsLocalized?.es?.[0]?.text).toBe('some text 2 es')
      expect(res.arrayWithIDsLocalized?.es?.[1]?.text).toBe('some text 3 es')
    })
  })

  test.describe('relationship $push', () => {
    test('should allow appending relationships using $push with single value', async ({
      nextbase,
    }) => {
      // First create some category documents
      const cat1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })
      const cat2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })

      // Create a post with initial relationship
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          categories: [cat1.id],
          title: 'Test Post',
        },
        depth: 0,
        overrideAccess: true,
      })

      expect(post.categories).toHaveLength(1)
      expect(post.categories?.[0]).toBe(cat1.id)

      // Append another relationship using $push
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          categories: {
            $push: cat2.id,
          },
        },
      })) as unknown as Post

      expect(result.categories).toHaveLength(2)
      // Handle both populated and non-populated relationships
      const resultIds = result.categories?.map((cat) => cat as string)
      expect(resultIds).toContain(cat1.id)
      expect(resultIds).toContain(cat2.id)
    })

    test('should allow appending relationships using $push with array', async ({ nextbase }) => {
      // Create category documents
      const cat1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })
      const cat2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })
      const cat3 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 3' },
        overrideAccess: true,
      })

      // Create post with initial relationship
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          categories: [cat1.id],
          title: 'Test Post',
        },
        overrideAccess: true,
      })

      // Append multiple relationships using $push
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          categories: {
            $push: [cat2.id, cat3.id],
          },
        },
      })) as unknown as Post

      expect(result.categories).toHaveLength(3)
      // Handle both populated and non-populated relationships
      const resultIds = result.categories?.map((cat) => cat as string)
      expect(resultIds).toContain(cat1.id)
      expect(resultIds).toContain(cat2.id)
      expect(resultIds).toContain(cat3.id)
    })

    test('should prevent duplicates when using $push', async ({ nextbase }) => {
      // Create category documents
      const cat1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })
      const cat2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })

      // Create post with initial relationships
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          categories: [cat1.id, cat2.id],
          title: 'Test Post',
        },
        overrideAccess: true,
      })

      // Try to append existing relationship - should not create duplicates
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          categories: {
            $push: [cat1.id, cat2.id], // Appending existing items
          },
        },
      })) as unknown as Post

      expect(result.categories).toHaveLength(2) // Should still be 2, no duplicates
      // Handle both populated and non-populated relationships
      const resultIds = result.categories?.map((cat) => cat as string)
      expect(resultIds).toContain(cat1.id)
      expect(resultIds).toContain(cat2.id)
    })

    test('should work with updateMany for bulk append operations', async ({ nextbase }) => {
      // Create category documents
      const cat1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })
      const cat2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })

      // Create multiple posts with initial relationships
      const post1 = await nextbase.create({
        collection: 'posts',
        data: {
          categories: [cat1.id],
          title: 'Post 1',
        },
        overrideAccess: true,
      })
      const post2 = await nextbase.create({
        collection: 'posts',
        data: {
          categories: [cat1.id],
          title: 'Post 2',
        },
        overrideAccess: true,
      })

      // Append cat2 to all posts using updateMany
      const result = (await nextbase.db.updateMany({
        collection: 'posts',
        data: {
          categories: {
            $push: cat2.id,
          },
        },
        where: {
          id: { in: [post1.id, post2.id] },
        },
      })) as unknown as Post[]

      expect(result).toHaveLength(2)
      result.forEach((post) => {
        expect(post.categories).toHaveLength(2)
        const categoryIds = post.categories?.map((cat) => cat as string)
        expect(categoryIds).toContain(cat1.id)
        expect(categoryIds).toContain(cat2.id)
      })
    })

    test('should append polymorphic relationships using $push', async ({ nextbase }) => {
      // Create a category and simple document for the polymorphic relationship
      const category = await nextbase.create({
        collection: 'categories',
        data: { title: 'Test Category' },
        overrideAccess: true,
      })
      const simple = await nextbase.create({
        collection: 'simple',
        data: { text: 'Test Simple' },
        overrideAccess: true,
      })

      // Create post with initial polymorphic relationship
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          polymorphicRelations: [
            {
              relationTo: 'categories',
              value: category.id,
            },
          ],
          title: 'Test Post',
        },
        depth: 0,
        overrideAccess: true, // Don't populate relationships
      })

      expect(post.polymorphicRelations).toHaveLength(1)
      expect(post.polymorphicRelations?.[0]).toEqual({
        relationTo: 'categories',
        value: category.id,
      })

      // Append another polymorphic relationship using $push
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          polymorphicRelations: {
            $push: [
              {
                relationTo: 'simple',
                value: simple.id,
              },
            ],
          },
        },
      })) as unknown as Post

      expect(result.polymorphicRelations).toHaveLength(2)
      expect(result.polymorphicRelations).toContainEqual({
        relationTo: 'categories',
        value: category.id,
      })
      expect(result.polymorphicRelations).toContainEqual({
        relationTo: 'simple',
        value: simple.id,
      })
    })

    test('should prevent duplicates in polymorphic relationships with $push', async ({
      nextbase,
    }) => {
      // Create a category
      const category = await nextbase.create({
        collection: 'categories',
        data: { title: 'Test Category' },
        overrideAccess: true,
      })

      // Create post with polymorphic relationship
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          polymorphicRelations: [
            {
              relationTo: 'categories',
              value: category.id,
            },
          ],
          title: 'Test Post',
        },
        depth: 0,
        overrideAccess: true,
      })

      // Try to append the same relationship - should not create duplicates
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          polymorphicRelations: {
            $push: [
              {
                relationTo: 'categories',
                value: category.id, // Same relationship
              },
            ],
          },
        },
      })) as unknown as Post

      expect(result.polymorphicRelations).toHaveLength(1) // Should still be 1, no duplicates
      expect(result.polymorphicRelations?.[0]).toEqual({
        relationTo: 'categories',
        value: category.id,
      })
    })

    test('should handle localized polymorphic relationships with $push', async ({ nextbase }) => {
      // Create documents for testing
      const category1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })
      const category2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })

      // Create post with localized polymorphic relationships
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          localizedPolymorphicRelations: [
            {
              relationTo: 'categories',
              value: category1.id,
            },
          ],
          title: 'Test Post',
        },
        depth: 0,
        locale: 'en',
        overrideAccess: true,
      })

      // Append relationship using $push with correct localized structure
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          localizedPolymorphicRelations: {
            en: {
              $push: [
                {
                  relationTo: 'categories',
                  value: category2.id,
                },
              ],
            },
          },
        },
      })) as unknown as Post

      expect(result.localizedPolymorphicRelations?.en).toHaveLength(2)
      expect(result.localizedPolymorphicRelations?.en).toContainEqual({
        relationTo: 'categories',
        value: category1.id,
      })
      expect(result.localizedPolymorphicRelations?.en).toContainEqual({
        relationTo: 'categories',
        value: category2.id,
      })
    })

    test('should handle nested localized polymorphic relationships with $push', async ({
      nextbase,
    }) => {
      // Create documents for the polymorphic relationship
      const category1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })

      const category2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })

      // Create a post with nested localized polymorphic relationship
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          testNestedGroup: {
            nestedLocalizedPolymorphicRelation: [
              {
                relationTo: 'categories',
                value: category1.id,
              },
            ],
          },
          title: 'Test Nested $push',
        },
        locale: 'en',
        overrideAccess: true,
      })

      // Use low-level API to push new items
      await nextbase.db.updateOne({
        collection: 'posts',
        data: {
          'testNestedGroup.nestedLocalizedPolymorphicRelation': {
            en: {
              $push: [
                {
                  relationTo: 'categories',
                  value: category2.id,
                },
              ],
            },
          },
        },
        where: { id: { equals: post.id } },
      })

      // Verify the operation worked
      const result = await nextbase.findByID({
        id: post.id,
        collection: 'posts',
        depth: 0,
        locale: 'en',
        overrideAccess: true,
      })

      expect(result.testNestedGroup?.nestedLocalizedPolymorphicRelation).toHaveLength(2)
      expect(result.testNestedGroup?.nestedLocalizedPolymorphicRelation).toContainEqual({
        relationTo: 'categories',
        value: category1.id,
      })
      expect(result.testNestedGroup?.nestedLocalizedPolymorphicRelation).toContainEqual({
        relationTo: 'categories',
        value: category2.id,
      })
    })
  })

  test.describe('relationship $remove', () => {
    test('should allow removing relationships using $remove with single value', async ({
      nextbase,
    }) => {
      // Create category documents
      const cat1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })
      const cat2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })

      // Create post with relationships
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          categories: [cat1.id, cat2.id],
          title: 'Test Post',
        },
        overrideAccess: true,
      })

      expect(post.categories).toHaveLength(2)

      // Remove one relationship using $remove
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          categories: {
            $remove: cat1.id,
          },
        },
      })) as unknown as Post

      expect(result.categories).toHaveLength(1)
      expect(result.categories?.[0]).toBe(cat2.id)
    })

    test('should allow removing relationships using $remove with array', async ({ nextbase }) => {
      // Create category documents
      const cat1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })
      const cat2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })
      const cat3 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 3' },
        overrideAccess: true,
      })

      // Create post with relationships
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          categories: [cat1.id, cat2.id, cat3.id],
          title: 'Test Post',
        },
        overrideAccess: true,
      })

      expect(post.categories).toHaveLength(3)

      // Remove multiple relationships using $remove
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          categories: {
            $remove: [cat1.id, cat3.id],
          },
        },
      })) as unknown as Post

      expect(result.categories).toHaveLength(1)
      expect(result.categories?.[0]).toBe(cat2.id)
    })

    test('should work with updateMany for bulk remove operations', async ({ nextbase }) => {
      // Create category documents
      const cat1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })
      const cat2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })
      const cat3 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 3' },
        overrideAccess: true,
      })

      // Create multiple posts with relationships
      const post1 = await nextbase.create({
        collection: 'posts',
        data: {
          categories: [cat1.id, cat2.id, cat3.id],
          title: 'Post 1',
        },
        overrideAccess: true,
      })
      const post2 = await nextbase.create({
        collection: 'posts',
        data: {
          categories: [cat1.id, cat2.id, cat3.id],
          title: 'Post 2',
        },
        overrideAccess: true,
      })

      // Remove cat1 and cat3 from all posts using updateMany
      const result = (await nextbase.db.updateMany({
        collection: 'posts',
        data: {
          categories: {
            $remove: [cat1.id, cat3.id],
          },
        },
        where: {
          id: { in: [post1.id, post2.id] },
        },
      })) as unknown as Post[]

      expect(result).toHaveLength(2)
      result.forEach((post) => {
        expect(post.categories).toHaveLength(1)
        const categoryIds = post.categories?.map((cat) => cat as string)
        expect(categoryIds).toContain(cat2.id)
        expect(categoryIds).not.toContain(cat1.id)
        expect(categoryIds).not.toContain(cat3.id)
      })
    })

    test('should remove polymorphic relationships using $remove', async ({ nextbase }) => {
      // Create documents
      const category1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Test Category 1' },
        overrideAccess: true,
      })
      const category2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Test Category 2' },
        overrideAccess: true,
      })

      // Create post with multiple polymorphic relationships
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          polymorphicRelations: [
            {
              relationTo: 'categories',
              value: category1.id,
            },
            {
              relationTo: 'categories',
              value: category2.id,
            },
          ],
          title: 'Test Post',
        },
        depth: 0,
        overrideAccess: true,
      })

      expect(post.polymorphicRelations).toHaveLength(2)

      // Remove one polymorphic relationship using $remove
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          polymorphicRelations: {
            $remove: [
              {
                relationTo: 'categories',
                value: category1.id,
              },
            ],
          },
        },
      })) as unknown as Post

      expect(result.polymorphicRelations).toHaveLength(1)
      expect(result.polymorphicRelations?.[0]).toEqual({
        relationTo: 'categories',
        value: category2.id,
      })
    })

    test('should remove multiple polymorphic relationships using $remove', async ({ nextbase }) => {
      // Create documents
      const category1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Test Category 1' },
        overrideAccess: true,
      })
      const category2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Test Category 2' },
        overrideAccess: true,
      })
      const simple = await nextbase.create({
        collection: 'simple',
        data: { text: 'Test Simple' },
        overrideAccess: true,
      })

      // Create post with multiple polymorphic relationships
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          polymorphicRelations: [
            { relationTo: 'categories', value: category1.id },
            { relationTo: 'categories', value: category2.id },
            { relationTo: 'simple', value: simple.id },
          ],
          title: 'Test Post',
        },
        depth: 0,
        overrideAccess: true,
      })

      expect(post.polymorphicRelations).toHaveLength(3)

      // Remove multiple polymorphic relationships using $remove
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          polymorphicRelations: {
            $remove: [
              { relationTo: 'categories', value: category1.id },
              { relationTo: 'simple', value: simple.id },
            ],
          },
        },
      })) as unknown as Post

      expect(result.polymorphicRelations).toHaveLength(1)
      expect(result.polymorphicRelations?.[0]).toEqual({
        relationTo: 'categories',
        value: category2.id,
      })
    })

    test('should handle localized polymorphic relationships with $remove', async ({ nextbase }) => {
      // Create documents for testing
      const category1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })
      const category2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })
      const category3 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 3' },
        overrideAccess: true,
      })

      // Create post with multiple localized polymorphic relationships
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          localizedPolymorphicRelations: [
            { relationTo: 'categories', value: category1.id },
            { relationTo: 'categories', value: category2.id },
            { relationTo: 'categories', value: category3.id },
          ],
          title: 'Test Post',
        },
        depth: 0,
        locale: 'en',
        overrideAccess: true,
      })

      // Remove relationships using $remove with correct localized structure
      const result = (await nextbase.db.updateOne({
        id: post.id,
        collection: 'posts',
        data: {
          localizedPolymorphicRelations: {
            en: {
              $remove: [
                { relationTo: 'categories', value: category1.id },
                { relationTo: 'categories', value: category3.id },
              ],
            },
          },
        },
      })) as unknown as Post

      expect(result.localizedPolymorphicRelations?.en).toHaveLength(1)
      expect(result.localizedPolymorphicRelations?.en).toContainEqual({
        relationTo: 'categories',
        value: category2.id,
      })
      expect(result.localizedPolymorphicRelations?.en).not.toContainEqual({
        relationTo: 'categories',
        value: category1.id,
      })
      expect(result.localizedPolymorphicRelations?.en).not.toContainEqual({
        relationTo: 'categories',
        value: category3.id,
      })
    })

    test('should handle nested localized polymorphic relationships with $remove', async ({
      nextbase,
    }) => {
      // Create documents for the polymorphic relationship
      const category1 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 1' },
        overrideAccess: true,
      })

      const category2 = await nextbase.create({
        collection: 'categories',
        data: { title: 'Category 2' },
        overrideAccess: true,
      })

      const simple1 = await nextbase.create({
        collection: 'simple',
        data: { text: 'Simple 1' },
        overrideAccess: true,
      })

      // Create a post with multiple items in nested localized polymorphic relationship
      const post = await nextbase.create({
        collection: 'posts',
        data: {
          testNestedGroup: {
            nestedLocalizedPolymorphicRelation: [
              {
                relationTo: 'categories',
                value: category1.id,
              },
              {
                relationTo: 'categories',
                value: category2.id,
              },
              {
                relationTo: 'simple',
                value: simple1.id,
              },
            ],
          },
          title: 'Test Nested $remove',
        },
        locale: 'en',
        overrideAccess: true,
      })

      // Use low-level API to remove items
      await nextbase.db.updateOne({
        collection: 'posts',
        data: {
          'testNestedGroup.nestedLocalizedPolymorphicRelation': {
            en: {
              $remove: [
                { relationTo: 'categories', value: category1.id },
                { relationTo: 'simple', value: simple1.id },
              ],
            },
          },
        },
        where: { id: { equals: post.id } },
      })

      // Verify the operation worked
      const result = await nextbase.findByID({
        id: post.id,
        collection: 'posts',
        depth: 0,
        locale: 'en',
        overrideAccess: true,
      })

      expect(result.testNestedGroup?.nestedLocalizedPolymorphicRelation).toHaveLength(1)
      expect(result.testNestedGroup?.nestedLocalizedPolymorphicRelation?.[0]).toEqual({
        relationTo: 'categories',
        value: category2.id,
      })
    })
  })

  test('should support x3 nesting blocks', async ({ nextbase }) => {
    const res = await nextbase.create({
      collection: 'posts',
      data: {
        blocks: [
          {
            blockType: 'block-third',
            nested: [
              {
                blockType: 'block-fourth',
                nested: [],
              },
            ],
          },
        ],
        title: 'title',
      },
      overrideAccess: true,
    })

    expect(res.blocks).toHaveLength(1)
    expect(res.blocks[0]?.nested).toHaveLength(1)
    expect(res.blocks[0]?.nested[0]?.nested).toHaveLength(0)
  })

  test('should delete nested block rows when their parent block is removed', async ({
    nextbase,
  }) => {
    if (nextbase.db.name === 'mongoose') {
      return
    }

    const post = await nextbase.create({
      collection: 'posts',
      data: {
        blocks: [{ blockType: 'block-third', nested: [{ blockType: 'block-fourth', nested: [] }] }],
        title: 'title',
      },
      overrideAccess: true,
    })

    await nextbase.update({
      id: post.id,
      collection: 'posts',
      data: { blocks: [] },
      overrideAccess: true,
    })

    // Nested block rows reference the document, not their parent block, so they are not
    // removed by a cascade. Left behind, they get merged into any block that later takes
    // the same `_path`.
    const db = nextbase.db as unknown as PostgresAdapter
    const nestedTable = db.tables[db.tableNameMap.get('posts_blocks_block_fourth')!]!
    const rows = await db.drizzle
      .select()
      .from(nestedTable)
      .where(sql`${nestedTable._parentID} = ${post.id}`)

    expect(rows).toHaveLength(0)
  })

  test('should ignore blocks that exist in the db but not in the config', async ({ nextbase }) => {
    // not possible w/ SQL anyway
    if (nextbase.db.name !== 'mongoose') {
      return
    }

    const res = await nextbase.db.collections['blocks-docs']?.collection.insertOne({
      testBlocks: [
        {
          id: '1',
          blockType: 'cta',
          text: 'valid block',
        },
        {
          id: '2',
          blockType: 'cta_2',
          text: 'non-valid block',
        },
      ],
      testBlocksLocalized: {
        en: [
          {
            id: '1',
            blockType: 'cta',
            text: 'valid block',
          },
          {
            id: '2',
            blockType: 'cta_2',
            text: 'non-valid block',
          },
        ],
      },
    })

    const doc = await nextbase.findByID({
      id: res?.insertedId?.toHexString() as string,
      collection: 'blocks-docs',
      locale: 'en',
      overrideAccess: true,
    })
    expect(doc.testBlocks).toHaveLength(1)
    expect(doc.testBlocks[0].id).toBe('1')
    expect(doc.testBlocksLocalized).toHaveLength(1)
    expect(doc.testBlocksLocalized[0].id).toBe('1')
  })

  test('should CRUD with blocks as JSON in SQL adapters', async ({ nextbase }) => {
    if (!('drizzle' in nextbase.db)) {
      return
    }

    process.env.NEXTBASE_FORCE_DRIZZLE_PUSH = 'true'
    nextbase.db.blocksAsJSON = true
    delete nextbase.db.pool
    await nextbase.db.init()
    await nextbase.db.connect()
    expect(nextbase.db.tables.blocks_docs.testBlocks).toBeDefined()
    expect(nextbase.db.tables.blocks_docs_locales.testBlocksLocalized).toBeDefined()
    const res = await nextbase.create({
      collection: 'blocks-docs',
      data: {
        testBlocks: [{ blockType: 'cta', text: 'text' }],
        testBlocksLocalized: [{ blockType: 'cta', text: 'text-localized' }],
      },
      overrideAccess: true,
    })
    expect(res.testBlocks[0]?.text).toBe('text')
    expect(res.testBlocksLocalized[0]?.text).toBe('text-localized')
    const res_es = await nextbase.update({
      id: res.id,
      collection: 'blocks-docs',
      data: {
        testBlocks: [{ blockType: 'cta', text: 'text_updated' }],
        testBlocksLocalized: [{ blockType: 'cta', text: 'text-localized-es' }],
      },
      locale: 'es',
      overrideAccess: true,
    })
    expect(res_es.testBlocks[0]?.text).toBe('text_updated')
    expect(res_es.testBlocksLocalized[0]?.text).toBe('text-localized-es')
    const res_all = await nextbase.findByID({
      id: res.id,
      collection: 'blocks-docs',
      locale: 'all',
      overrideAccess: true,
    })
    expect(res_all.testBlocks[0]?.text).toBe('text_updated')
    expect(res_all.testBlocksLocalized.es[0]?.text).toBe('text-localized-es')
    expect(res_all.testBlocksLocalized.en[0]?.text).toBe('text-localized')
    nextbase.db.blocksAsJSON = false
    process.env.NEXTBASE_FORCE_DRIZZLE_PUSH = 'false'
    delete nextbase.db.pool
    await nextbase.db.init()
    await nextbase.db.connect()
  })

  test.options(
    'ensure mongodb query sanitization does not duplicate IDs',
    { db: 'mongo' },
    ({ nextbase }) => {
      const res: any = sanitizeQueryValue({
        field: {
          name: '_id',
          type: 'text',
        },
        hasCustomID: false,
        operator: 'in',
        parentIsLocalized: false,
        path: '_id',
        nextbase,
        val: ['68378b649ca45274fb10126f'],
      })

      expect(res?.val).toHaveLength(1)
      expect(typeof res?.val?.[0]).toBe('object')
      expect(JSON.parse(JSON.stringify(res)).val[0]).toEqual('68378b649ca45274fb10126f')
    },
  )

  test.options(
    'ensure mongodb respects collation when using collection in the config',
    { db: 'mongo' },
    async ({ nextbase }) => {
      // Clear any existing documents
      await nextbase.delete({ collection: 'simple', overrideAccess: true, where: {} })

      const expectedUnsortedItems = ['Євген', 'Віктор', 'Роман']
      const expectedSortedItems = ['Віктор', 'Євген', 'Роман']

      const simple_1 = await nextbase.create({
        collection: 'simple',
        data: { text: 'Роман' },
        locale: 'uk',
        overrideAccess: true,
      })
      const simple_2 = await nextbase.create({
        collection: 'simple',
        data: { text: 'Віктор' },
        locale: 'uk',
        overrideAccess: true,
      })
      const simple_3 = await nextbase.create({
        collection: 'simple',
        data: { text: 'Євген' },
        locale: 'uk',
        overrideAccess: true,
      })

      const results = await nextbase.find({
        collection: 'simple',
        locale: 'uk',
        overrideAccess: true,
        sort: 'text',
      })

      const initialMappedResults = results.docs.map((doc) => doc.text)

      expect(initialMappedResults).toEqual(expectedUnsortedItems)

      nextbase.db.collation = { strength: 1 }

      const resultsWithCollation = await nextbase.find({
        collection: 'simple',
        locale: 'uk',
        overrideAccess: true,
        sort: 'text',
      })

      const collatedMappedResults = resultsWithCollation.docs.map((doc) => doc.text)

      console.log({ docs: JSON.stringify(collatedMappedResults) })

      expect(collatedMappedResults).toEqual(expectedSortedItems)
    },
  )

  test.options(
    'ensure mongodb collation works with draft pagination without sort',
    { db: 'mongo' },
    async ({ nextbase }) => {
      // Clear any existing documents
      await nextbase.delete({ collection: 'categories', overrideAccess: true, where: {} })

      // Create 15 draft documents
      const createdIds: (number | string)[] = []
      for (let i = 0; i < 15; i++) {
        const doc = await nextbase.create({
          collection: 'categories',
          data: { name: `Category ${i}` },
          draft: true,
          overrideAccess: true,
        })
        createdIds.push(doc.id)
      }

      // Enable collation
      nextbase.db.collation = { strength: 2 }

      // Query drafts WITHOUT sort - this is the scenario that breaks
      const resultsNoSort = await nextbase.find({
        collection: 'categories',
        draft: true,
        limit: 10,
        overrideAccess: true,
        // No sort parameter
      })

      console.log({
        docsLength: resultsNoSort.docs.length,
        hasNextPage: resultsNoSort.hasNextPage,
        totalDocs: resultsNoSort.totalDocs,
        totalPages: resultsNoSort.totalPages,
      })

      // The bug: totalDocs returns 10 (same as limit) instead of 15
      expect(resultsNoSort.totalDocs).toBe(15)
      expect(resultsNoSort.totalPages).toBe(2)
      expect(resultsNoSort.hasNextPage).toBe(true)
      expect(resultsNoSort.docs.length).toBe(10)

      // Clean up
      for (const id of createdIds) {
        await nextbase.delete({ id, collection: 'categories', overrideAccess: true })
      }

      // Reset collation
      nextbase.db.collation = undefined
    },
  )
})
