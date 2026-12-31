import type { CollectionSlug, GlobalSlug, Nextbase } from 'nextbase'

import { toSnakeCase } from 'drizzle-orm/casing'

import type { DraftPost } from './nextbase-types.js'

import { isMongoose } from '../__helpers/shared/isMongoose.js'

/**
 * Creates multiple versions of a document by updating it sequentially
 *
 * @example
 * const doc = await createVersions({
 *   nextbase,
 *   collection: 'draft-posts',
 *   data: { title: 'Test' },
 *   total: 10
 * })
 */

/**
 * Creates a draft document with standard blocksField structure
 *
 * @example
 * const draft = await createDraftDocument({
 *   nextbase,
 *   collection: 'draft-posts',
 *   title: 'My Draft',
 *   description: 'Test description'
 * })
 */
export async function createDraftDocument({
  additionalData = {},
  blocksField,
  collection,
  description = 'Description',
  nextbase,
  title,
}: {
  additionalData?: Record<string, any>
  blocksField?: DraftPost['blocksField']
  collection: string
  description?: string
  nextbase: Nextbase
  title: string
}) {
  const defaultBlocksField: DraftPost['blocksField'] = [
    {
      blockType: 'block',
      localized: null,
      text: 'Hello World',
    },
  ]

  return await nextbase.create({
    collection,
    data: {
      blocksField: blocksField || defaultBlocksField,
      description,
      radio: 'test',
      title,
      ...additionalData,
    },
    depth: 0,
    draft: true,
    overrideAccess: true,
  })
}

/**
 * Creates a document with many versions by incrementally updating a field
 *
 * @example
 * const { id, versions } = await createDocumentWithManyVersions({
 *   nextbase,
 *   collection: 'draft-posts',
 *   initialData: { title: 'Initial Title' },
 *   versionCount: 10,
 *   updateField: 'title',
 *   updateValue: (i) => `Title Version ${i}`
 * })
 */
export async function createDocumentWithManyVersions({
  collection,
  draft = false,
  initialData,
  nextbase,
  updateField,
  updateValue,
  versionCount = 10,
}: {
  collection: string
  draft?: boolean
  initialData: Record<string, any>
  nextbase: Nextbase
  updateField: string
  updateValue: (index: number) => any
  versionCount?: number
}) {
  const doc = await nextbase.create({
    collection,
    data: initialData,
    depth: 0,
    draft,
    overrideAccess: true,
  })

  const versions = [doc]

  for (let i = 1; i < versionCount; i++) {
    const updated = await nextbase.update({
      id: doc.id,
      collection,
      data: {
        [updateField]: updateValue(i),
      },
      depth: 0,
      overrideAccess: true,
    })
    versions.push(updated)
  }

  return { id: doc.id, versions }
}

export async function cleanupDocuments({
  nextbase,
  collectionSlugs,
}: {
  collectionSlugs: CollectionSlug[]
  nextbase: Nextbase
}) {
  for (const collectionSlug of collectionSlugs) {
    await nextbase.delete({
      collection: collectionSlug,
      where: {
        id: {
          exists: true,
        },
      },
      overrideAccess: true,
    })
  }
}

export async function cleanupGlobal({
  nextbase,
  globalSlug,
  deleteRecord = false,
}: {
  deleteRecord?: boolean
  globalSlug: GlobalSlug
  nextbase: Nextbase
}) {
  if (isMongoose(nextbase)) {
    if (deleteRecord) {
      await nextbase.db.globals.deleteOne({ globalType: globalSlug })
    } else {
      await nextbase.db.updateGlobal({
        slug: globalSlug,
        data: {
          title: {},
          content: {},
        },
      })
    }
  } else {
    await nextbase.db.drizzle.delete(nextbase.db.tables[toSnakeCase(globalSlug)])
  }

  await nextbase.db.deleteVersions({
    globalSlug,
    where: {},
  })
}
