import type { PostgresAdapter } from '@nextbasecms/db-postgres'
import type {
  Nextbase,
  NextbaseRequest,
  SanitizedCollectionConfig,
  SanitizedGlobalConfig,
} from 'nextbase'

import { Locked, NotFound } from 'nextbase'
import { wait } from 'nextbase/shared'
import { expect } from 'vitest'

import type { Post, User } from './nextbase-types.js'

import { test } from '../__helpers/int/vitest.js'
import { devUser } from '../credentials.js'
import { menuSlug } from './globals/Menu/index.js'
import { pagesSlug, postsSlug, simpleSlug, usersSlug } from './slugs.js'

const lockedDocumentCollection = 'nextbase-locked-documents'

test.suite('Locked documents', { config: './config.ts', resetBetweenTests: false }, () => {
  let post: Post
  let user: any
  let user2: any
  let postConfig: SanitizedCollectionConfig

  test.beforeAll(async ({ nextbaseInstance: nextbase }) => {
    postConfig = nextbase.config.collections.find(
      ({ slug }) => slug === postsSlug,
    ) as SanitizedCollectionConfig

    const loginResult = await nextbase.login({
      collection: 'users',
      data: {
        email: devUser.email,
        password: devUser.password,
      },
      overrideAccess: true,
    })

    user = loginResult.user

    user2 = await nextbase.create({
      collection: 'users',
      data: {
        email: 'test@nextbasecms.com',
        password: 'test',
      },
      overrideAccess: true,
    })

    post = await nextbase.create({
      collection: postsSlug,
      data: {
        text: 'some post',
      },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: pagesSlug,
      data: {
        text: 'some page',
      },
      overrideAccess: true,
    })

    await nextbase.updateGlobal({
      slug: menuSlug,
      data: {
        globalText: 'global text',
      },
      overrideAccess: true,
    })
  })

  test.afterEach(() => {
    postConfig.lockDocuments = { duration: 300 }
  })

  test('should update unlocked document - collection', async ({ nextbase }) => {
    const updatedPost = await nextbase.update({
      collection: postsSlug,
      data: {
        text: 'updated post',
      },
      id: post.id,
      overrideAccess: true,
    })

    expect(updatedPost.text).toEqual('updated post')
  })

  test('should update unlocked document - global', async ({ nextbase }) => {
    const updatedGlobalMenu = await nextbase.updateGlobal({
      slug: menuSlug,
      data: {
        globalText: 'updated global text',
      },
      overrideAccess: true,
    })

    expect(updatedGlobalMenu.globalText).toEqual('updated global text')
  })

  test('should delete unlocked document - collection', async ({ nextbase }) => {
    const { docs } = await nextbase.find({
      collection: postsSlug,
      depth: 0,
      overrideAccess: true,
    })

    expect(docs).toHaveLength(2)

    await nextbase.delete({
      collection: postsSlug,
      id: post.id,
      overrideAccess: true,
    })

    const { docs: deletedResults } = await nextbase.find({
      collection: postsSlug,
      depth: 0,
      overrideAccess: true,
    })

    expect(deletedResults).toHaveLength(1)
  })

  test('should allow update of stale locked document - collection', async ({ nextbase }) => {
    const newPost2 = await nextbase.create({
      collection: postsSlug,
      data: {
        text: 'new post 2',
      },
      overrideAccess: true,
    })

    // Set lock duration to 1 second for testing purposes
    postConfig.lockDocuments = { duration: 1 }

    // Give locking ownership to another user
    const lockedDocInstance = await nextbase.create({
      collection: lockedDocumentCollection,
      data: {
        user: {
          relationTo: 'users',
          value: user2.id,
        },
        document: {
          relationTo: 'posts',
          value: newPost2.id,
        },
        globalSlug: undefined,
      },
      overrideAccess: true,
    })

    await wait(1100)

    const updateLockedDoc = await nextbase.update({
      collection: postsSlug,
      data: {
        text: 'updated post 2',
      },
      overrideLock: false,
      id: newPost2.id,
      overrideAccess: true,
    })
    postConfig.lockDocuments = { duration: 300 }

    // Should allow update since editedAt date is past expiration duration.
    // Therefore the document is considered stale
    expect(updateLockedDoc.text).toEqual('updated post 2')

    // Check to make sure the document does not exist in nextbase-locked-documents anymore
    await expect(
      nextbase.findByID({
        collection: lockedDocumentCollection,
        id: lockedDocInstance.id,
        overrideAccess: true,
      }),
    ).rejects.toBeInstanceOf(NotFound)

    const docsFromLocksCollection = await nextbase.find({
      collection: lockedDocumentCollection,
      where: {
        id: { equals: lockedDocInstance.id },
      },
      overrideAccess: true,
    })

    // Updating a document with the local API should not keep a stored doc
    // in the nextbase-locked-documents collection
    expect(docsFromLocksCollection.docs).toHaveLength(0)
  })

  test('should allow update of stale locked document - global', async ({ nextbase }) => {
    // Set lock duration to 1 second for testing purposes
    const globalConfig = nextbase.config.globals.find(
      ({ slug }) => slug === menuSlug,
    ) as SanitizedGlobalConfig
    globalConfig.lockDocuments = { duration: 1 }
    // Give locking ownership to another user
    const lockedGlobalInstance = await nextbase.create({
      collection: lockedDocumentCollection,
      data: {
        user: {
          relationTo: 'users',
          value: user2.id,
        },
        document: undefined,
        globalSlug: menuSlug,
      },
      overrideAccess: true,
    })

    await wait(1100)

    const updateGlobalLockedDoc = await nextbase.updateGlobal({
      data: {
        globalText: 'global text 2',
      },
      overrideLock: false,
      slug: menuSlug,
      overrideAccess: true,
    })
    globalConfig.lockDocuments = { duration: 300 }

    // Should allow update since editedAt date is past expiration duration.
    // Therefore the document is considered stale
    expect(updateGlobalLockedDoc.globalText).toEqual('global text 2')

    // Check to make sure the document does not exist in nextbase-locked-documents anymore
    await expect(
      nextbase.findByID({
        collection: lockedDocumentCollection,
        id: lockedGlobalInstance.id,
        overrideAccess: true,
      }),
    ).rejects.toBeInstanceOf(NotFound)

    const docsFromLocksCollection = await nextbase.find({
      collection: lockedDocumentCollection,
      where: {
        id: { equals: lockedGlobalInstance.id },
      },
      overrideAccess: true,
    })

    // Updating a document with the local API should not keep a stored doc
    // in the nextbase-locked-documents collection
    expect(docsFromLocksCollection.docs).toHaveLength(0)
  })

  test('should not allow update of locked document - collection', async ({ nextbase }) => {
    const newPost = await nextbase.create({
      collection: postsSlug,
      data: {
        text: 'some post',
      },
      overrideAccess: true,
    })

    // Give locking ownership to another user
    await nextbase.create({
      collection: lockedDocumentCollection,
      data: {
        document: {
          relationTo: 'posts',
          value: newPost.id,
        },
        globalSlug: undefined,
        user: {
          relationTo: 'users',
          value: user2.id,
        },
      },
      overrideAccess: true,
    })

    const operation = nextbase.update({
      collection: postsSlug,
      data: {
        text: 'updated post',
      },
      overrideLock: false, // necessary to trigger the lock check
      id: newPost.id,
      overrideAccess: true,
    })

    await expect(operation).rejects.toBeInstanceOf(Locked)
    await expect(operation).rejects.toThrow(
      /currently locked by another user and cannot be updated/,
    )

    const updatedPost = await nextbase.findByID({
      collection: postsSlug,
      id: newPost.id,
      overrideAccess: true,
    })

    // Should not allow update - expect data not to change
    expect(updatedPost.text).toEqual('some post')
  })

  test('should not allow update of locked document - global', async ({ nextbase }) => {
    // Give locking ownership to another user
    await nextbase.create({
      collection: lockedDocumentCollection,
      data: {
        document: undefined,
        globalSlug: menuSlug,
        user: {
          relationTo: 'users',
          value: user2.id,
        },
      },
      overrideAccess: true,
    })

    const operation = nextbase.updateGlobal({
      data: {
        globalText: 'updated global text',
      },
      overrideLock: false, // necessary to trigger the lock check
      slug: menuSlug,
      overrideAccess: true,
    })

    await expect(operation).rejects.toBeInstanceOf(Locked)
    await expect(operation).rejects.toThrow(
      /currently locked by another user and cannot be updated/,
    )

    const updatedGlobalMenu = await nextbase.findGlobal({
      slug: menuSlug,
      overrideAccess: true,
    })

    // Should not allow update - expect data not to change
    expect(updatedGlobalMenu.globalText).toEqual('global text 2')
  })

  // Try to delete locked document (collection)
  test('should not allow delete of locked document - collection', async ({ nextbase }) => {
    const newPost3 = await nextbase.create({
      collection: postsSlug,
      data: {
        text: 'new post 3',
      },
      overrideAccess: true,
    })

    // Give locking ownership to another user
    await nextbase.create({
      collection: lockedDocumentCollection,
      data: {
        document: {
          relationTo: 'posts',
          value: newPost3.id,
        },
        globalSlug: undefined,
        user: {
          relationTo: 'users',
          value: user2.id,
        },
      },
      overrideAccess: true,
    })

    const operation = nextbase.delete({
      collection: postsSlug,
      id: newPost3.id,
      overrideLock: false,
      overrideAccess: true, // necessary to trigger the lock check
    })

    await expect(operation).rejects.toBeInstanceOf(Locked)
    await expect(operation).rejects.toThrow(/currently locked and cannot be deleted/)

    const findPostDocs = await nextbase.find({
      collection: postsSlug,
      where: {
        id: { equals: newPost3.id },
      },
      overrideAccess: true,
    })

    expect(findPostDocs.docs).toHaveLength(1)
  })

  test('should allow delete of stale locked document - collection', async ({ nextbase }) => {
    const newPost4 = await nextbase.create({
      collection: postsSlug,
      data: {
        text: 'new post 4',
      },
      overrideAccess: true,
    })

    // Set lock duration to 1 second for testing purposes
    postConfig.lockDocuments = { duration: 1 }

    // Give locking ownership to another user
    const lockedDocInstance = await nextbase.create({
      collection: lockedDocumentCollection,
      data: {
        user: {
          relationTo: 'users',
          value: user2.id,
        },
        document: {
          relationTo: 'posts',
          value: newPost4.id,
        },
        globalSlug: undefined,
      },
      overrideAccess: true,
    })

    await wait(1100)

    await nextbase.delete({
      collection: postsSlug,
      id: newPost4.id,
      overrideLock: false,
      overrideAccess: true,
    })

    const findPostDocs = await nextbase.find({
      collection: postsSlug,
      where: {
        id: { equals: newPost4.id },
      },
      overrideAccess: true,
    })

    expect(findPostDocs.docs).toHaveLength(0)

    // Check to make sure the document does not exist in nextbase-locked-documents anymore
    await expect(
      nextbase.findByID({
        collection: lockedDocumentCollection,
        id: lockedDocInstance.id,
        overrideAccess: true,
      }),
    ).rejects.toBeInstanceOf(NotFound)

    const docsFromLocksCollection = await nextbase.find({
      collection: lockedDocumentCollection,
      where: {
        id: { equals: lockedDocInstance.id },
      },
      overrideAccess: true,
    })

    expect(docsFromLocksCollection.docs).toHaveLength(0)
  })

  test('should allow update of locked document w/ overrideLock flag - collection', async ({
    nextbase,
  }) => {
    const newPost5 = await nextbase.create({
      collection: postsSlug,
      data: {
        text: 'new post 5',
      },
      overrideAccess: true,
    })

    // Give locking ownership to another user
    const lockedDocInstance = await nextbase.create({
      collection: lockedDocumentCollection,
      data: {
        user: {
          relationTo: 'users',
          value: user2.id,
        },
        document: {
          relationTo: 'posts',
          value: newPost5.id,
        },
        globalSlug: undefined,
      },
      overrideAccess: true,
    })

    const updateLockedDoc = await nextbase.update({
      collection: postsSlug,
      data: {
        text: 'updated post 5',
      },
      id: newPost5.id,
      overrideLock: true,
      overrideAccess: true,
    })

    // Should allow update since using overrideLock flag
    expect(updateLockedDoc.text).toEqual('updated post 5')

    // Check to make sure the document does not exist in nextbase-locked-documents anymore
    await expect(
      nextbase.findByID({
        collection: lockedDocumentCollection,
        id: lockedDocInstance.id,
        overrideAccess: true,
      }),
    ).rejects.toBeInstanceOf(NotFound)

    const docsFromLocksCollection = await nextbase.find({
      collection: lockedDocumentCollection,
      where: {
        id: { equals: lockedDocInstance.id },
      },
      overrideAccess: true,
    })

    // Updating a document with the local API should not keep a stored doc
    // in the nextbase-locked-documents collection
    expect(docsFromLocksCollection.docs).toHaveLength(0)
  })

  test('should allow update of locked document w/ overrideLock flag - global', async ({
    nextbase,
  }) => {
    // Give locking ownership to another user
    const lockedGlobalInstance = await nextbase.create({
      collection: lockedDocumentCollection,
      data: {
        globalSlug: menuSlug,
        user: {
          relationTo: 'users',
          value: user2.id,
        },
        document: undefined,
      },
      overrideAccess: true,
    })

    const updateGlobalLockedDoc = await nextbase.updateGlobal({
      data: {
        globalText: 'updated global text 2',
      },
      slug: menuSlug,
      overrideLock: true,
      overrideAccess: true,
    })

    // Should allow update since using overrideLock flag
    expect(updateGlobalLockedDoc.globalText).toEqual('updated global text 2')

    // Check to make sure the document does not exist in nextbase-locked-documents anymore
    await expect(
      nextbase.findByID({
        collection: lockedDocumentCollection,
        id: lockedGlobalInstance.id,
        overrideAccess: true,
      }),
    ).rejects.toBeInstanceOf(NotFound)

    const docsFromLocksCollection = await nextbase.find({
      collection: lockedDocumentCollection,
      where: {
        id: { equals: lockedGlobalInstance.id },
      },
      overrideAccess: true,
    })

    // Updating a document with the local API should not keep a stored doc
    // in the nextbase-locked-documents collection
    expect(docsFromLocksCollection.docs).toHaveLength(0)
  })

  test('should allow delete of locked document w/ overrideLock flag - collection', async ({
    nextbase,
  }) => {
    const newPost6 = await nextbase.create({
      collection: postsSlug,
      data: {
        text: 'new post 6',
      },
      overrideAccess: true,
    })

    // Give locking ownership to another user
    const lockedDocInstance = await nextbase.create({
      collection: lockedDocumentCollection,
      data: {
        user: {
          relationTo: 'users',
          value: user2.id,
        },
        document: {
          relationTo: 'posts',
          value: newPost6.id,
        },
        globalSlug: undefined,
      },
      overrideAccess: true,
    })

    await nextbase.delete({
      collection: postsSlug,
      id: newPost6.id,
      overrideLock: true,
      overrideAccess: true,
    })

    const findPostDocs = await nextbase.find({
      collection: postsSlug,
      where: {
        id: { equals: newPost6.id },
      },
      overrideAccess: true,
    })

    expect(findPostDocs.docs).toHaveLength(0)

    // Check to make sure the document does not exist in nextbase-locked-documents anymore
    await expect(
      nextbase.findByID({
        collection: lockedDocumentCollection,
        id: lockedDocInstance.id,
        overrideAccess: true,
      }),
    ).rejects.toBeInstanceOf(NotFound)

    const docsFromLocksCollection = await nextbase.find({
      collection: lockedDocumentCollection,
      where: {
        id: { equals: lockedDocInstance.id },
      },
      overrideAccess: true,
    })

    expect(docsFromLocksCollection.docs).toHaveLength(0)
  })

  test('should allow take over on locked doc (simulates take over modal from admin ui)', async ({
    nextbase,
  }) => {
    const newPost7 = await nextbase.create({
      collection: postsSlug,
      data: {
        text: 'new post 7',
      },
      overrideAccess: true,
    })

    const lockedDocInstance = await nextbase.create({
      collection: lockedDocumentCollection,
      data: {
        user: {
          relationTo: 'users',
          value: user2.id,
        },
        document: {
          relationTo: 'posts',
          value: newPost7.id,
        },
        globalSlug: undefined,
      },
      overrideAccess: true,
    })

    // This is the take over action - changing the user to the current user
    await nextbase.update({
      collection: 'nextbase-locked-documents',
      data: {
        user: { relationTo: 'users', value: user?.id },
      },
      id: lockedDocInstance.id,
      overrideAccess: true,
    })

    const docsFromLocksCollection = await nextbase.find({
      collection: lockedDocumentCollection,
      where: {
        'user.value': { equals: user.id },
      },
      overrideAccess: true,
    })

    expect(docsFromLocksCollection.docs).toHaveLength(1)
    expect((docsFromLocksCollection.docs[0]?.user.value as User)?.id).toEqual(user.id)
  })

  test.options.describe(
    'Postgres lock transactions',
    { db: (adapter) => adapter === 'postgres' },
    () => {
      for (const isolationLevel of ['read committed', 'repeatable read', 'serializable'] as const) {
        test(`should reject a save locked after the first ${isolationLevel} read`, async ({
          nextbase,
        }) => {
          const doc = await nextbase.create({
            collection: simpleSlug,
            data: { fieldA: 'before' },
            overrideAccess: true,
          })
          const transactionID = await nextbase.db.beginTransaction({ isolationLevel })

          if (!transactionID) {
            throw new Error('Expected a Postgres transaction')
          }

          try {
            const req = { transactionID }

            await nextbase.findByID({
              collection: simpleSlug,
              id: doc.id,
              overrideAccess: true,
              req,
            })
            await nextbase.create({
              collection: lockedDocumentCollection,
              data: {
                document: { relationTo: simpleSlug, value: doc.id },
                user: { relationTo: usersSlug, value: user2.id },
              },
              overrideAccess: true,
            })

            await expect(
              nextbase.update({
                collection: simpleSlug,
                id: doc.id,
                data: { fieldA: 'after' },
                overrideAccess: true,
                overrideLock: false,
                req,
                user,
              }),
            ).rejects.toBeInstanceOf(Locked)
          } finally {
            await nextbase.db.rollbackTransaction(transactionID)
          }

          const remaining = await nextbase.findByID({
            collection: simpleSlug,
            id: doc.id,
            overrideAccess: true,
          })

          expect(remaining.fieldA).toBe('before')
        })

        test(`should skip a bulk delete locked after the first ${isolationLevel} read`, async ({
          nextbase,
        }) => {
          const doc = await nextbase.create({
            collection: simpleSlug,
            data: {},
            overrideAccess: true,
          })
          const transactionID = await nextbase.db.beginTransaction({ isolationLevel })

          if (!transactionID) {
            throw new Error('Expected a Postgres transaction')
          }

          try {
            const req = { transactionID }

            await nextbase.findByID({
              collection: simpleSlug,
              id: doc.id,
              overrideAccess: true,
              req,
            })
            await nextbase.create({
              collection: lockedDocumentCollection,
              data: {
                document: { relationTo: simpleSlug, value: doc.id },
                user: { relationTo: usersSlug, value: user2.id },
              },
              overrideAccess: true,
            })

            const result = await nextbase.delete({
              collection: simpleSlug,
              where: { id: { equals: doc.id } },
              overrideAccess: true,
              overrideLock: false,
              req,
              user,
            })

            expect(result.docs).toEqual([])
            expect(result.errors).toEqual([
              expect.objectContaining({
                id: doc.id,
                message: expect.stringContaining('currently locked'),
              }),
            ])
          } finally {
            await nextbase.db.rollbackTransaction(transactionID)
          }

          const remaining = await nextbase.findByID({
            collection: simpleSlug,
            id: doc.id,
            overrideAccess: true,
          })

          expect(remaining.id).toBe(doc.id)
        })
      }

      test('should save a document using an automatically managed transaction with a full pool', async ({
        nextbase,
      }) => {
        const doc = await nextbase.create({
          collection: simpleSlug,
          user,
          data: { fieldA: 'before' },
        })

        await withLimitedPostgresPool({
          max: 1,
          nextbase,
          operation: () =>
            nextbase.update({
              collection: simpleSlug,
              user,
              id: doc.id,
              data: { fieldA: 'after' },
              overrideLock: false,
            }),
        })

        const persisted = await nextbase.findByID({ collection: simpleSlug, user, id: doc.id })

        expect(persisted.fieldA).toBe('after')
      })

      test('should commit a save and its nested hook update with a full pool', async ({
        nextbase,
      }) => {
        const doc = await nextbase.create({
          collection: simpleSlug,
          user,
          data: { fieldA: 'before' },
        })
        const relatedDoc = await nextbase.create({
          collection: simpleSlug,
          user,
          data: { fieldA: 'related before' },
        })
        const collectionConfig = nextbase.collections[simpleSlug].config
        const originalBeforeChange = collectionConfig.hooks.beforeChange

        try {
          collectionConfig.hooks.beforeChange = [
            ...originalBeforeChange,
            async ({ data, originalDoc, req }) => {
              if (originalDoc?.id === doc.id) {
                await req.nextbase.update({
                  collection: simpleSlug,
                  user,
                  id: relatedDoc.id,
                  data: { fieldA: 'related after' },
                  overrideLock: false,
                  req,
                })
              }

              return data
            },
          ]

          await withLimitedPostgresPool({
            max: 1,
            nextbase,
            operation: () =>
              nextbase.update({
                collection: simpleSlug,
                user,
                id: doc.id,
                data: { fieldA: 'after' },
                overrideLock: false,
              }),
          })

          const persisted = await nextbase.findByID({ collection: simpleSlug, user, id: doc.id })
          const persistedRelated = await nextbase.findByID({
            collection: simpleSlug,
            user,
            id: relatedDoc.id,
          })

          expect(persisted.fieldA).toBe('after')
          expect(persistedRelated.fieldA).toBe('related after')
        } finally {
          collectionConfig.hooks.beforeChange = originalBeforeChange
        }
      })

      test('should save a document using its existing transaction', async ({ nextbase }) => {
        const doc = await nextbase.create({
          collection: simpleSlug,
          overrideAccess: true,
          data: { fieldA: 'before' },
        })

        const updated = await withFullPostgresPool({
          nextbase,
          operation: ({ req }) =>
            nextbase.update({
              collection: simpleSlug,
              overrideAccess: true,
              id: doc.id,
              data: { fieldA: 'after' },
              overrideLock: false,
              req,
            }),
        })

        expect(updated.fieldA).toBe('after')
      })

      test('should bulk delete documents using its existing transaction', async ({ nextbase }) => {
        const first = await nextbase.create({
          collection: simpleSlug,
          overrideAccess: true,
          data: {},
        })
        const second = await nextbase.create({
          collection: simpleSlug,
          overrideAccess: true,
          data: {},
        })

        const result = await withFullPostgresPool({
          nextbase,
          operation: ({ req }) =>
            nextbase.delete({
              collection: simpleSlug,
              overrideAccess: true,
              where: { id: { in: [first.id, second.id] } },
              overrideLock: false,
              req,
            }),
        })

        expect(result.errors).toEqual([])
        expect(result.docs.map(({ id }) => id).sort()).toEqual([first.id, second.id].sort())
      })
    },
  )
})

async function withFullPostgresPool<T>({
  operation,
  nextbase,
}: {
  operation: (args: { req: Partial<NextbaseRequest> }) => Promise<T>
  nextbase: Nextbase
}): Promise<T> {
  const transactionIDs: (number | string)[] = []

  return withLimitedPostgresPool({
    max: 2,
    nextbase,
    operation: async () => {
      try {
        // Reserve both connections so an independent lock read cannot borrow another.
        for (let index = 0; index < 2; index++) {
          const transactionID = await nextbase.db.beginTransaction()

          if (!transactionID) {
            throw new Error('Expected Postgres to start a transaction')
          }

          transactionIDs.push(transactionID)
        }

        return await operation({ req: { transactionID: transactionIDs[0] } })
      } finally {
        await Promise.all(transactionIDs.map((id) => nextbase.db.rollbackTransaction(id)))
      }
    },
  })
}

async function withLimitedPostgresPool<T>({
  max,
  operation,
  nextbase,
}: {
  max: number
  operation: () => Promise<T>
  nextbase: Nextbase
}): Promise<T> {
  const { pool } = nextbase.db as unknown as PostgresAdapter
  const originalConnectionTimeout = pool.options.connectionTimeoutMillis
  const originalMax = pool.options.max

  try {
    // Bound acquisition waits so a lock read outside the transaction fails instead of hanging.
    pool.options.connectionTimeoutMillis = 2000
    pool.options.max = max

    while (pool.totalCount > pool.options.max && pool.idleCount > 0) {
      const client = await pool.connect()

      client.release(true)
    }

    return await operation()
  } finally {
    pool.options.connectionTimeoutMillis = originalConnectionTimeout
    pool.options.max = originalMax
  }
}
