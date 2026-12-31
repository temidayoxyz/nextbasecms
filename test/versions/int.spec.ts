import type { JsonObject, Nextbase } from 'nextbase'

import {
  getUpcomingScheduledPublishHandler,
  schedulePublishHandler,
} from '@nextbasecms/ui/utilities/schedulePublishHandler'
import fs from 'fs'
import path from 'path'
import {
  createNextbaseRequest,
  Forbidden,
  getFileByPath,
  NotFound,
  restoreVersionOperationGlobal,
  saveVersion,
  ValidationError,
} from 'nextbase'
import { wait } from 'nextbase/shared'
import * as qs from 'qs-esm'
import { fileURLToPath } from 'url'
import { expect, onTestFinished, vi } from 'vitest'

import type { RESTClient } from '../__helpers/shared/RESTClient.js'
import type { DraftHookCall } from './draftHookCalls.js'
import type { AutosaveMultiSelectPost, DraftPost } from './nextbase-types.js'

import { test } from '../__helpers/int/vitest.js'
import { devUser } from '../credentials.js'
import { cloudStorageDeletedFilenames } from './collections/DraftsWithUploadCloudStorage.js'
import { registerValidationDraftHookCalls } from './draftHookCalls.js'
import { cleanupDocuments, cleanupGlobal, createDraftDocument } from './helpers.js'
import {
  autosaveCollectionSlug,
  autoSaveGlobalSlug,
  autosaveWithMultiSelectCollectionSlug,
  draftCollectionSlug,
  draftGlobalSlug,
  draftUnlimitedGlobalSlug,
  draftWithUploadCloudStorageCollectionSlug,
  draftWithUploadCollectionSlug,
  errorOnUnpublishSlug,
  localizedCollectionSlug,
  localizedGlobalSlug,
  nestedArraySelectCollectionSlug,
  restoreAccessCollectionSlug,
  restoreAccessGlobalSlug,
  restoreAccessLocalizedCollectionSlug,
  restoreAccessNoVersionsGlobalSlug,
  secondaryAdminUserCollectionSlug,
  simpleDraftGlobalSlug,
  versionCollectionSlug,
  versionsDisabledCollectionSlug,
  versionsDisabledGlobalSlug,
} from './slugs.js'

const collectionGraphQLOriginalTitle = 'autosave title'

const globalGraphQLOriginalTitle = 'updated global title'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const formatGraphQLID = ({ nextbase }: { nextbase: Nextbase }, id: number | string) =>
  nextbase.db.defaultIDType === 'number' ? id : `"${id}"`

const expectDraftHookCalls = ({
  calls,
  draft,
  stages,
}: {
  calls: DraftHookCall[]
  draft: boolean | undefined
  stages: string[]
}) => {
  expect([...new Set(calls.map(({ stage }) => stage))].sort()).toEqual([...stages].sort())
  expect(calls.every((call) => call.draft === draft)).toBe(true)
}

const seedGlobalSiblingLocales = async ({
  slug,
  nextbase,
  title,
}: {
  nextbase: Nextbase
  slug: typeof autoSaveGlobalSlug | typeof draftGlobalSlug
  title: string
}) => {
  for (const locale of ['es', 'de']) {
    await nextbase.updateGlobal({
      slug,
      data: { title: `${title} ${locale}` },
      draft: true,
      locale,
      overrideAccess: true,
    })
  }
}

const seedDraftCollectionSiblingLocales = async ({
  id,
  nextbase,
  title,
}: {
  id: number | string
  nextbase: Nextbase
  title: string
}) => {
  for (const locale of ['es', 'de']) {
    await nextbase.update({
      id,
      collection: draftCollectionSlug,
      data: { title: `${title} ${locale}` },
      draft: true,
      locale,
      overrideAccess: true,
    })
  }
}

test.suite('Versions', { config: './config.ts', resetBetweenTests: false }, () => {
  let secondaryAdminUser: JsonObject
  let user: JsonObject

  test.beforeAll(async ({ nextbaseInstance: nextbase, restClientInstance: restClient }) => {
    const { user: loggedInUser } = await restClient.login({
      slug: 'users',
      credentials: devUser,
    })
    user = {
      ...loggedInUser,
      collection: 'users',
    }

    const newSecondaryAdminUser = await nextbase.create({
      collection: secondaryAdminUserCollectionSlug,
      data: {
        email: 'secondary-admin@nextbasecms.com',
        password: devUser.password,
      },
      depth: 0,
      overrideAccess: true,
    })

    secondaryAdminUser = {
      ...newSecondaryAdminUser,
      collection: secondaryAdminUserCollectionSlug,
    }
  })

  test.afterEach(async ({ nextbase }) => {
    await nextbase.delete({
      collection: 'nextbase-jobs',
      overrideAccess: true,
      where: {},
    })
  })

  test.describe('Collections - Local', () => {
    test('passes the effective draft save mode to collection and nested field hooks', async ({
      nextbase,
    }) => {
      const stages = [
        'collection.beforeValidate',
        'collection.beforeChange',
        'collection.afterChange',
        'field.beforeValidate',
        'field.beforeChange',
        'field.afterChange',
      ]
      const title = `draft hook mode ${Date.now()}`
      const createCalls: DraftHookCall[] = []
      const doc = await nextbase.create({
        collection: draftCollectionSlug,
        context: { draftHookCalls: createCalls },
        data: { description: 'description', title },
        draft: true,
        overrideAccess: true,
      })

      try {
        expectDraftHookCalls({ calls: createCalls, draft: true, stages })
        // Draft creation still inserts an initial main document.
        expect(
          (
            await nextbase.findByID({
              id: doc.id,
              collection: draftCollectionSlug,
              overrideAccess: true,
            })
          ).id,
        ).toBe(doc.id)

        const draftCalls: DraftHookCall[] = []
        await nextbase.update({
          id: doc.id,
          collection: draftCollectionSlug,
          context: { draftHookCalls: draftCalls },
          data: { title: `${title} version` },
          draft: true,
          overrideAccess: true,
        })
        expectDraftHookCalls({ calls: draftCalls, draft: true, stages })
        expect(
          (
            await nextbase.findByID({
              id: doc.id,
              collection: draftCollectionSlug,
              overrideAccess: true,
            })
          ).title,
        ).toBe(title)

        const mainCalls: DraftHookCall[] = []
        await nextbase.update({
          id: doc.id,
          collection: draftCollectionSlug,
          context: { draftHookCalls: mainCalls },
          data: { _status: 'draft', title: `${title} main` },
          draft: false,
          overrideAccess: true,
        })
        expectDraftHookCalls({ calls: mainCalls, draft: false, stages })
        expect(
          (
            await nextbase.findByID({
              id: doc.id,
              collection: draftCollectionSlug,
              overrideAccess: true,
            })
          ).title,
        ).toBe(`${title} main`)

        const publishCalls: DraftHookCall[] = []
        await nextbase.update({
          id: doc.id,
          collection: draftCollectionSlug,
          context: { draftHookCalls: publishCalls },
          data: { _status: 'published', title: `${title} published` },
          draft: true,
          overrideAccess: true,
        })
        expectDraftHookCalls({ calls: publishCalls, draft: false, stages })

        const validationCalls: DraftHookCall[] = []
        const token = `${title} validation`
        const unregister = registerValidationDraftHookCalls({ calls: validationCalls, token })
        try {
          const validation = await nextbase.validate({
            id: doc.id,
            collection: draftCollectionSlug,
            context: { draftHookToken: token },
            data: { title: `${title} validated` },
            draft: true,
            overrideAccess: true,
          })
          expect(validation.valid).toBe(true)
        } finally {
          unregister()
        }
        expectDraftHookCalls({
          calls: validationCalls,
          draft: undefined,
          stages: stages.filter((stage) => !stage.endsWith('afterChange')),
        })
      } finally {
        await nextbase.delete({ id: doc.id, collection: draftCollectionSlug, overrideAccess: true })
      }
    })

    test('passes the restore destination to collection and nested field hooks', async ({
      nextbase,
    }) => {
      const stages = [
        'collection.beforeValidate',
        'collection.beforeChange',
        'collection.afterChange',
        'field.beforeValidate',
        'field.beforeChange',
        'field.afterChange',
      ]
      const title = `restore hook mode ${Date.now()}`
      const doc = await nextbase.create({
        collection: draftCollectionSlug,
        data: { _status: 'published', description: 'description', title },
        overrideAccess: true,
      })

      try {
        const { docs } = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: { parent: { equals: doc.id } },
        })
        const versionID = docs[0]!.id
        await nextbase.update({
          id: doc.id,
          collection: draftCollectionSlug,
          data: { _status: 'published', title: `${title} current` },
          overrideAccess: true,
        })

        const draftCalls: DraftHookCall[] = []
        await nextbase.restoreVersion({
          id: versionID,
          collection: draftCollectionSlug,
          context: { draftHookCalls: draftCalls },
          draft: true,
          overrideAccess: true,
        })
        expectDraftHookCalls({ calls: draftCalls, draft: true, stages })
        expect(
          (
            await nextbase.findByID({
              id: doc.id,
              collection: draftCollectionSlug,
              overrideAccess: true,
            })
          ).title,
        ).toBe(`${title} current`)

        const mainCalls: DraftHookCall[] = []
        await nextbase.restoreVersion({
          id: versionID,
          collection: draftCollectionSlug,
          context: { draftHookCalls: mainCalls },
          draft: false,
          overrideAccess: true,
        })
        expectDraftHookCalls({ calls: mainCalls, draft: false, stages })
        expect(
          (
            await nextbase.findByID({
              id: doc.id,
              collection: draftCollectionSlug,
              overrideAccess: true,
            })
          ).title,
        ).toBe(title)
      } finally {
        await nextbase.delete({ id: doc.id, collection: draftCollectionSlug, overrideAccess: true })
      }
    })
    test('should reject invalid IDs before finding a draft collection document', async ({
      nextbase,
    }) => {
      const invalidIDs: unknown[] = [undefined, null, '', Number.NaN, Number.POSITIVE_INFINITY, {}]

      for (const invalidID of invalidIDs) {
        await expect(
          nextbase.findByID({
            id: invalidID as string,
            collection: draftCollectionSlug,
            draft: true,
          }),
        ).rejects.toBeInstanceOf(NotFound)
      }
    })

    test.describe('Create', () => {
      test('should allow creating a draft with missing required field data', async ({
        nextbase,
      }) => {
        const draft = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: {
            description: undefined,
            title: 'i have a title',
          },
          draft: true,
          overrideAccess: true,
        })

        expect(draft.id).toBeDefined()
      })

      test('should allow a new version to be created and updated', async ({ nextbase }) => {
        const updatedTitle = 'Here is an updated post title in EN'

        // Create initial post
        const autosavePost = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: {
            description: '345j23o4ifj34jf54g',
            title: 'Here is an autosave post in EN',
          },
          overrideAccess: true,
        })

        // Update to create a version
        await nextbase.update({
          id: autosavePost.id,
          collection: autosaveCollectionSlug,
          data: {
            title: updatedTitle,
          },
          overrideAccess: true,
        })

        // Get versions
        const versions = await nextbase.findVersions({
          collection: autosaveCollectionSlug,
          overrideAccess: true,
          where: {
            parent: {
              equals: autosavePost.id,
            },
          },
        })

        const updatedPost = await nextbase.findByID({
          id: autosavePost.id,
          collection: autosaveCollectionSlug,
          overrideAccess: true,
        })
        expect(updatedPost.title).toBe(updatedTitle)
        expect(updatedPost._status).toStrictEqual('draft')
        expect(versions.docs[0].id).toBeDefined()
      })

      test('should allow saving multiple versions of models with unique fields', async ({
        nextbase,
      }) => {
        const autosavePost = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: {
            description: 'description 1',
            title: 'unique unchanging title',
          },
          overrideAccess: true,
        })

        await nextbase.update({
          id: autosavePost.id,
          collection: autosaveCollectionSlug,
          data: {
            description: 'description 2',
          },
          overrideAccess: true,
        })

        const finalDescription = 'final description'

        const secondUpdate = await nextbase.update({
          id: autosavePost.id,
          collection: autosaveCollectionSlug,
          data: {
            description: finalDescription,
          },
          overrideAccess: true,
        })

        expect(secondUpdate.description).toBe(finalDescription)
      })

      test('should allow a version to be retrieved by ID', async ({ nextbase }) => {
        // Create a post and update it to generate a version
        const autosavePost = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: {
            description: 'test description',
            title: 'initial title',
          },
          overrideAccess: true,
        })

        await nextbase.update({
          id: autosavePost.id,
          collection: autosaveCollectionSlug,
          data: {
            title: 'updated title',
          },
          overrideAccess: true,
        })

        // Get the version ID
        const versions = await nextbase.findVersions({
          collection: autosaveCollectionSlug,
          overrideAccess: true,
          where: {
            parent: {
              equals: autosavePost.id,
            },
          },
        })

        const versionID = versions.docs[0].id

        // Retrieve version by ID
        const version = await nextbase.findVersionByID({
          id: versionID,
          collection: autosaveCollectionSlug,
          overrideAccess: true,
        })

        expect(version.id).toStrictEqual(versionID)
      })

      test('should allow a version to save locales properly', async ({ nextbase }) => {
        const englishTitle = 'Title in EN'
        const spanishTitle = 'Title in ES'

        // Create initial post
        const autosavePost = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: {
            description: 'test description',
            title: 'initial title',
          },
          overrideAccess: true,
        })

        await nextbase.update({
          id: autosavePost.id,
          collection: autosaveCollectionSlug,
          data: {
            title: englishTitle,
          },
          overrideAccess: true,
        })

        const updatedPostES = await nextbase.update({
          id: autosavePost.id,
          collection: autosaveCollectionSlug,
          data: {
            title: spanishTitle,
          },
          locale: 'es',
          overrideAccess: true,
        })

        expect(updatedPostES.title).toBe(spanishTitle)

        const newEnglishTitle = 'New title in EN'

        await nextbase.update({
          id: autosavePost.id,
          collection: autosaveCollectionSlug,
          data: {
            title: newEnglishTitle,
          },
          overrideAccess: true,
        })

        const versions = await nextbase.findVersions({
          collection: autosaveCollectionSlug,
          locale: 'all',
          overrideAccess: true,
          where: {
            parent: {
              equals: autosavePost.id,
            },
          },
        })

        expect(versions.docs[0].version.title.en).toStrictEqual(newEnglishTitle)
        expect(versions.docs[0].version.title.es).toStrictEqual(spanishTitle)
      })

      // https://example.invalid/nextbase/issues/4827
      test('should query drafts with relation', async ({ nextbase }) => {
        const draftPost = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'Description',
            title: 'Some Title',
          },
          overrideAccess: true,
        })

        await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'Description',
            relation: draftPost.id,
            title: 'With Relation',
          },
          overrideAccess: true,
        })

        const query = {
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: {
            relation: {
              equals: draftPost.id,
            },
          },
        }
        const all = await nextbase.find(query)
        const drafts = await nextbase.find({ ...query, draft: true })

        expect(all.docs).toHaveLength(1)
        expect(drafts.docs).toHaveLength(1)
      })

      test('should have different createdAt in a new version while the same version.createdAt', async ({
        nextbase,
      }) => {
        const doc = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: { description: 'descr', title: 'title' },
          overrideAccess: true,
        })

        await wait(10)

        const upd = await nextbase.update({
          id: doc.id,
          collection: autosaveCollectionSlug,
          data: {},
          overrideAccess: true,
        })

        expect(upd.createdAt).toBe(doc.createdAt)

        const {
          docs: [latestVersionData],
        } = await nextbase.findVersions({
          collection: autosaveCollectionSlug,
          overrideAccess: true,
          where: {
            and: [
              {
                latest: {
                  equals: true,
                },
                parent: {
                  equals: doc.id,
                },
              },
            ],
          },
        })

        // Version itself should have new createdAt
        expect(new Date(latestVersionData.createdAt) > new Date(doc.createdAt)).toBe(true)
        // But the same createdAt in version data!
        expect(latestVersionData.version.createdAt).toBe(doc.createdAt)

        const fromNonVersionsTable = await nextbase.findByID({
          id: doc.id,
          collection: autosaveCollectionSlug,
          draft: false,
          overrideAccess: true,
        })

        // createdAt from non-versions should be the same as version_createdAt in versions
        expect(fromNonVersionsTable.createdAt).toBe(latestVersionData.version.createdAt)
        // When creating new version - updatedAt should match version.updatedAt
        expect(fromNonVersionsTable.updatedAt).toBe(latestVersionData.version.updatedAt)
      })

      test('should allow to create with a localized relationships inside a localized array and a block', async ({
        nextbase,
      }) => {
        const post = await nextbase.create({ collection: 'posts', data: {}, overrideAccess: true })
        const res = await nextbase.create({
          collection: 'localized-posts',
          data: {
            blocks: [
              {
                array: [
                  {
                    relationship: post.id,
                  },
                ],
                blockType: 'block',
              },
            ],
          },
          depth: 0,
          draft: true,
          overrideAccess: true,
        })
        expect(res.blocks[0]?.array[0]?.relationship).toEqual(post.id)
        const {
          docs: [resFromVersions],
        } = await nextbase.findVersions({
          collection: 'localized-posts',
          depth: 0,
          overrideAccess: true,
          where: { parent: { equals: res.id } },
        })
        expect(resFromVersions?.version.blocks[0]?.array[0]?.relationship).toEqual(post.id)
      })

      test('should not create new versions with autosave:true', async ({ nextbase }) => {
        const post = await nextbase.create({
          collection: 'autosave-posts',
          data: { _status: 'draft', description: 'description', title: 'post' },
          draft: true,
          overrideAccess: true,
        })

        await nextbase.update({
          id: post.id,
          autosave: true,
          collection: 'autosave-posts',
          data: { title: 'autosave' },
          draft: true,
          overrideAccess: true,
        })

        const getVersionsCount = async () => {
          const { totalDocs: versionsCount } = await nextbase.countVersions({
            collection: 'autosave-posts',
            overrideAccess: true,
            where: {
              parent: { equals: post.id },
            },
          })

          return versionsCount
        }

        expect(await getVersionsCount()).toBe(2)

        // id
        await nextbase.update({
          id: post.id,
          autosave: true,
          collection: 'autosave-posts',
          data: { title: 'post-updated-1' },
          draft: true,
          overrideAccess: true,
        })

        expect(await getVersionsCount()).toBe(2)

        // where
        await nextbase.update({
          autosave: true,
          collection: 'autosave-posts',
          data: { title: 'post-updated-2' },
          draft: true,
          overrideAccess: true,
          where: { id: { equals: post.id } },
        })
        expect(await getVersionsCount()).toBe(2)
      })

      test('should show autosave changes after reload on a published document', async ({
        nextbase,
      }) => {
        // Bug: When autosave is enabled, editing a published document and then reloading
        // should show the draft changes ("Changed" status). Previously, reload showed
        // "Published" status with the button disabled, even though draft content persisted.
        const published = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: { _status: 'published', description: 'original', title: 'Published Post' },
          overrideAccess: true,
        })

        // Autosave a change on the published document
        await nextbase.update({
          id: published.id,
          autosave: true,
          collection: autosaveCollectionSlug,
          data: { title: 'Autosaved Title' },
          draft: true,
          overrideAccess: true,
        })

        // Simulate page reload: read the latest draft version (what getLatestCollectionVersion does)
        const { docs: latestVersions } = await nextbase.findVersions({
          collection: autosaveCollectionSlug,
          limit: 1,
          overrideAccess: true,
          sort: '-updatedAt',
          where: {
            and: [{ parent: { equals: published.id } }, { latest: { equals: true } }],
          },
        })

        expect(latestVersions).toHaveLength(1)
        expect(latestVersions[0].version.title).toBe('Autosaved Title')
        // The draft version should exist and be findable, proving the UI would show "Changed"
      })

      test('should update existing draft version during repeated autosaves instead of creating new ones', async ({
        nextbase,
      }) => {
        // Bug: Auto Save when changing content kept adding a new version EVERY time
        // instead of updating the existing draft one.
        const published = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: { _status: 'published', description: 'desc', title: 'Original' },
          overrideAccess: true,
        })

        // First autosave creates a draft version
        await nextbase.update({
          id: published.id,
          autosave: true,
          collection: autosaveCollectionSlug,
          data: { title: 'Change 1' },
          draft: true,
          overrideAccess: true,
        })

        const countAfterFirst = await nextbase.countVersions({
          collection: autosaveCollectionSlug,
          overrideAccess: true,
          where: { parent: { equals: published.id } },
        })

        // Second autosave should update the existing draft, NOT create a new one
        await nextbase.update({
          id: published.id,
          autosave: true,
          collection: autosaveCollectionSlug,
          data: { title: 'Change 2' },
          draft: true,
          overrideAccess: true,
        })

        const countAfterSecond = await nextbase.countVersions({
          collection: autosaveCollectionSlug,
          overrideAccess: true,
          where: { parent: { equals: published.id } },
        })

        expect(countAfterSecond.totalDocs).toBe(countAfterFirst.totalDocs)

        // Third autosave — still same count
        await nextbase.update({
          id: published.id,
          autosave: true,
          collection: autosaveCollectionSlug,
          data: { title: 'Change 3' },
          draft: true,
          overrideAccess: true,
        })

        const countAfterThird = await nextbase.countVersions({
          collection: autosaveCollectionSlug,
          overrideAccess: true,
          where: { parent: { equals: published.id } },
        })

        expect(countAfterThird.totalDocs).toBe(countAfterFirst.totalDocs)

        // Verify the latest version has the most recent content
        const { docs } = await nextbase.findVersions({
          collection: autosaveCollectionSlug,
          limit: 1,
          overrideAccess: true,
          sort: '-updatedAt',
          where: { parent: { equals: published.id } },
        })

        expect(docs[0].version.title).toBe('Change 3')
      })

      test('should return null when saving a version with returning:false', async ({ nextbase }) => {
        const collection = autosaveCollectionSlug
        const collectionConfig = nextbase.collections[autosaveCollectionSlug].config

        const post = await nextbase.create({
          collection,
          data: { description: 'description' },
          draft: true,
          overrideAccess: true,
        })

        const docWithLocales = await nextbase.findByID({
          id: post.id,
          collection,
          locale: 'all',
          overrideAccess: true,
        })

        const result = await saveVersion({
          id: post.id,
          collection: collectionConfig,
          docWithLocales,
          operation: 'create',
          nextbase,
          returning: false,
        })

        expect(result).toBeNull()
      })
    })

    test.describe('Duplicate', () => {
      test('should duplicate a versioned document as a draft', async ({ nextbase }) => {
        const originalDoc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'published',
            description: 'Original description',
            title: 'Original Title',
          },
          draft: false,
          overrideAccess: true,
        })

        const duplicatedDoc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'draft',
          },
          draft: true,
          duplicateFromID: originalDoc.id,
          overrideAccess: true,
        })

        expect(duplicatedDoc._status).toBe('draft')

        await nextbase.delete({
          id: originalDoc.id,
          collection: draftCollectionSlug,
          overrideAccess: true,
        })
        await nextbase.delete({
          id: duplicatedDoc.id,
          collection: draftCollectionSlug,
          overrideAccess: true,
        })
      })

      test('should duplicate a draft document with empty required fields via local API', async ({
        nextbase,
      }) => {
        const originalDoc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'draft',
            title: 'Draft with partial data',
          },
          draft: true,
          overrideAccess: true,
        })

        // description is required but missing — duplicate should still succeed as a draft
        const duplicatedDoc = await nextbase.duplicate({
          id: originalDoc.id,
          collection: draftCollectionSlug,
          draft: true,
          overrideAccess: true,
        })

        expect(duplicatedDoc._status).toBe('draft')
        expect(duplicatedDoc.id).not.toEqual(originalDoc.id)
        expect(duplicatedDoc.title).toContain('Draft with partial data')

        await nextbase.delete({
          id: originalDoc.id,
          collection: draftCollectionSlug,
          overrideAccess: true,
        })
        await nextbase.delete({
          id: duplicatedDoc.id,
          collection: draftCollectionSlug,
          overrideAccess: true,
        })
      })

      test('should duplicate a draft document with empty required fields via REST API without explicit draft param', async ({
        nextbase,
        restClient,
      }) => {
        const originalDoc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'draft',
            title: 'REST draft partial',
          },
          draft: true,
          overrideAccess: true,
        })

        // Mimics the admin UI: POST to /:collection/:id/duplicate
        // with { _status: 'draft' } in body and NO draft query parameter
        const response = await restClient.POST(
          `/${draftCollectionSlug}/${originalDoc.id}/duplicate`,
          {
            body: JSON.stringify({ _status: 'draft' }),
          },
        )

        const { doc } = await response.json()

        expect(response.status).toBe(200)
        expect(doc._status).toBe('draft')
        expect(doc.id).not.toEqual(originalDoc.id)

        await nextbase.delete({
          id: originalDoc.id,
          collection: draftCollectionSlug,
          overrideAccess: true,
        })
        await nextbase.delete({ id: doc.id, collection: draftCollectionSlug, overrideAccess: true })
      })
    })

    test.describe('Query operations', () => {
      test('should paginate versions', async ({ nextbase }) => {
        const versions = await nextbase.findVersions({
          collection: draftCollectionSlug,
          limit: 5,
          overrideAccess: true,
        })
        const versionsPage2 = await nextbase.findVersions({
          collection: draftCollectionSlug,
          limit: 5,
          overrideAccess: true,
          page: 2,
        })

        expect(versions.docs).toHaveLength(5)
        expect(versions.page).toBe(1)
        expect(versionsPage2.docs).toHaveLength(5)
        expect(versionsPage2.page).toBe(2)

        expect(versions.docs[0]!.id).not.toBe(versionsPage2.docs[0]!.id)
      })

      test('should query drafts with sort', async ({ nextbase }) => {
        const draftsAscending = await nextbase.find({
          collection: draftCollectionSlug,
          draft: true,
          overrideAccess: true,
          sort: 'title',
        })

        const draftsDescending = await nextbase.find({
          collection: draftCollectionSlug,
          draft: true,
          overrideAccess: true,
          sort: '-title',
        })

        expect(draftsAscending).toBeDefined()
        expect(draftsDescending).toBeDefined()
        expect(draftsAscending.docs[0]).toMatchObject(
          draftsDescending.docs[draftsDescending.docs.length - 1],
        )
      })

      test('should `findVersions` with sort', async ({ nextbase }) => {
        const draftsAscending = await nextbase.findVersions({
          collection: draftCollectionSlug,
          draft: true,
          limit: 100,
          overrideAccess: true,
          sort: 'createdAt',
        })

        const draftsDescending = await nextbase.findVersions({
          collection: draftCollectionSlug,
          draft: true,
          limit: 100,
          overrideAccess: true,
          sort: '-createdAt',
        })

        expect(draftsAscending).toBeDefined()
        expect(draftsDescending).toBeDefined()
        expect(draftsAscending.docs[0]).toMatchObject(
          draftsDescending.docs[draftsDescending.docs.length - 1],
        )
      })

      test('should findVersions with limit: 0', async ({ nextbase }) => {
        const doc = await nextbase.create({
          collection: draftCollectionSlug,
          data: { description: 'a', title: 'test-doc' },
          overrideAccess: true,
        })

        for (let i = 0; i < 100; i++) {
          await nextbase.update({
            id: doc.id,
            collection: draftCollectionSlug,
            data: {},
            overrideAccess: true,
          })
        }
        const res = await nextbase.findVersions({
          collection: draftCollectionSlug,
          limit: 0,
          overrideAccess: true,
          where: { parent: { equals: doc.id } },
        })
        expect(res.docs).toHaveLength(101)
      })
    })

    test.describe('Draft read access', () => {
      const createdDocumentIDs: (number | string)[] = []

      test.afterEach(async ({ nextbase }) => {
        for (const id of createdDocumentIDs) {
          await nextbase.delete({ id, collection: draftCollectionSlug, overrideAccess: true })
        }
        createdDocumentIDs.length = 0
      })

      test('should return a base document without versions when reading drafts', async ({
        nextbase,
      }) => {
        const document = await nextbase.db.create({
          collection: draftCollectionSlug,
          data: {
            description: 'Document created before drafts were enabled',
          },
        })
        createdDocumentIDs.push(document.id)

        const result = await nextbase.findByID({
          id: document.id,
          collection: draftCollectionSlug,
          draft: true,
          overrideAccess: false,
        })

        expect(result).toMatchObject({
          id: document.id,
          description: 'Document created before drafts were enabled',
        })
      })

      test('should evaluate findByID access against the latest draft when the base document is denied', async ({
        nextbase,
      }) => {
        const document = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'base denied',
            title: 'Draft access allowed',
          },
          draft: true,
          overrideAccess: true,
        })
        createdDocumentIDs.push(document.id)

        await nextbase.update({
          id: document.id,
          collection: draftCollectionSlug,
          data: {
            description: 'draft allowed',
          },
          draft: true,
          overrideAccess: true,
        })

        const result = await nextbase.findByID({
          id: document.id,
          collection: draftCollectionSlug,
          context: {
            draftAccessDescription: 'draft allowed',
          },
          disableErrors: true,
          draft: true,
          overrideAccess: false,
        })

        expect(result?.description).toBe('draft allowed')
      })

      test('should deny findByID access when only the base document matches', async ({
        nextbase,
      }) => {
        const document = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'base allowed',
            title: 'Draft access denied',
          },
          draft: true,
          overrideAccess: true,
        })
        createdDocumentIDs.push(document.id)

        await nextbase.update({
          id: document.id,
          collection: draftCollectionSlug,
          data: {
            description: 'draft denied',
          },
          draft: true,
          overrideAccess: true,
        })

        const result = await nextbase.findByID({
          id: document.id,
          collection: draftCollectionSlug,
          context: {
            draftAccessDescription: 'base allowed',
          },
          disableErrors: true,
          draft: true,
          overrideAccess: false,
        })

        expect(result).toBeNull()
      })
    })

    test.describe('Restore', () => {
      test.afterEach(async ({ nextbase }) => {
        await cleanupDocuments({
          collectionSlugs: [draftCollectionSlug],
          nextbase,
        })
      })

      test('should save the full document as the new version when a restore has select', async ({
        nextbase,
      }) => {
        const post = await nextbase.create({
          collection: draftCollectionSlug,
          data: { _status: 'published', description: 'description', title: 'restore with select' },
          overrideAccess: true,
        })
        const { docs } = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: { parent: { equals: post.id } },
        })

        const restored = await nextbase.restoreVersion({
          id: docs[0]!.id,
          collection: draftCollectionSlug,
          overrideAccess: true,
          select: { title: true },
        })
        const { docs: latest } = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: { and: [{ parent: { equals: post.id } }, { latest: { equals: true } }] },
        })

        expect(restored).not.toHaveProperty('description')
        expect(latest[0]!.version).toMatchObject({
          description: 'description',
          title: 'restore with select',
        })
      })

      test('should return `findVersions` in correct order', async ({ nextbase }) => {
        const somePost = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'description 1',
            title: 'first post',
          },
          overrideAccess: true,
        })

        const updatedPost = await nextbase.update({
          id: somePost.id,
          collection: draftCollectionSlug,
          data: {
            title: 'This should be the latest version',
          },
          overrideAccess: true,
        })

        const versions = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: {
            parent: { equals: somePost.id },
          },
        })

        expect(versions.docs[0]!.version.title).toBe(updatedPost.title)
      })
      test('should allow a version to be restored', async ({ nextbase }) => {
        const title2 = 'Another updated post title in EN'
        const updated = 'updated'

        const versionedPost = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'version description',
            title: 'version title',
          },
          draft: true,
          overrideAccess: true,
        })

        let updatedPost = await nextbase.update({
          id: versionedPost.id,
          collection: draftCollectionSlug,
          data: {
            blocksField: [
              {
                blockType: 'block',
                localized: 'text',
                text: 'text',
              },
            ],
            title: title2,
          },
          draft: true,
          overrideAccess: true,
        })

        updatedPost = await nextbase.update({
          id: versionedPost.id,
          collection: draftCollectionSlug,
          data: {
            blocksField: [
              {
                id: updatedPost.blocksField?.[0]!.id,
                blockName: 'breakpoint',
                blockType: 'block',
                localized: updated,
                text: updated,
              },
            ],
            title: title2,
          },
          draft: true,
          overrideAccess: true,
        })

        expect(updatedPost.title).toBe(title2)
        expect(updatedPost.blocksField?.[0]!.text).toBe(updated)
        expect(updatedPost.blocksField?.[0]!.localized).toBe(updated)

        // Make sure it was updated correctly
        const draftFromUpdatedPost = await nextbase.findByID({
          id: versionedPost.id,
          collection: draftCollectionSlug,
          draft: true,
          overrideAccess: true,
        })
        expect(draftFromUpdatedPost.title).toBe(title2)
        expect(draftFromUpdatedPost.blocksField).toHaveLength(1)
        expect(draftFromUpdatedPost.blocksField?.[0]!.localized).toStrictEqual(updated)

        const versions = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: {
            parent: {
              equals: versionedPost.id,
            },
          },
        })

        const versionToRestore = versions.docs[versions.docs.length - 1]
        // restore to previous version
        const restoredVersion = await nextbase.restoreVersion({
          id: versionToRestore!.id,
          collection: draftCollectionSlug,
          overrideAccess: true,
        })

        expect({ ...restoredVersion }).toMatchObject({
          ...versionToRestore!.version,
          updatedAt: restoredVersion.updatedAt,
        })

        const latestDraft = await nextbase.findByID({
          id: versionedPost.id,
          collection: draftCollectionSlug,
          draft: true,
          overrideAccess: true,
        })

        expect(latestDraft).toMatchObject({
          ...versionToRestore!.version,
          // timestamps cannot be guaranteed to be the exact same to the milliseconds
          createdAt: latestDraft.createdAt,
          updatedAt: latestDraft.updatedAt,
        })
        expect(latestDraft.blocksField).toHaveLength(0)
      })

      test('should restore a version via REST when a relationship field with filterOptions is set', async ({
        nextbase,
        restClient,
      }) => {
        const target = await nextbase.create({
          collection: draftCollectionSlug,
          data: { description: 'target', title: 'filter-options target' },
          draft: true,
          overrideAccess: true,
        })

        const doc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'has relation',
            relationWithFilterOptions: [target.id],
            title: 'filter-options doc',
          },
          draft: true,
          overrideAccess: true,
        })

        await nextbase.update({
          id: doc.id,
          collection: draftCollectionSlug,
          data: {
            relationWithFilterOptions: [target.id],
            title: 'filter-options doc updated',
          },
          draft: true,
          overrideAccess: true,
        })

        const versions = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: { parent: { equals: doc.id } },
        })

        const versionToRestore = versions.docs[versions.docs.length - 1]
        expect(versionToRestore?.version.relationWithFilterOptions).toBeDefined()

        // Mimics the admin UI restore button: POST /:collection/versions/:id
        const response = await restClient.POST(
          `/${draftCollectionSlug}/versions/${versionToRestore!.id}`,
        )
        const body = await response.json()

        expect(response.status).toBe(200)
        expect(body.errors).toBeUndefined()

        const restored = await nextbase.findByID({
          id: doc.id,
          collection: draftCollectionSlug,
          depth: 0,
          draft: true,
          overrideAccess: true,
        })
        expect(restored.relationWithFilterOptions).toStrictEqual([target.id])

        await nextbase.delete({ id: doc.id, collection: draftCollectionSlug, overrideAccess: true })
        await nextbase.delete({
          id: target.id,
          collection: draftCollectionSlug,
          overrideAccess: true,
        })
      })

      test('should not copy current document fields into restored version', async ({ nextbase }) => {
        // Create doc with a block (only text set), leaving radio/select/localized unset
        const doc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            blocksField: [
              {
                blockType: 'block',
                text: 'original-text',
              },
            ],
            description: 'initial description',
            title: 'leak test',
          },
          draft: true,
          overrideAccess: true,
        })

        const blockId = doc.blocksField?.[0]!.id

        // Update doc to set radio, select, and block localized field
        await nextbase.update({
          id: doc.id,
          collection: draftCollectionSlug,
          data: {
            blocksField: [
              {
                id: blockId,
                blockType: 'block',
                localized: 'leaked-value',
                text: 'original-text',
              },
            ],
            description: 'updated description',
            radio: 'test',
            select: ['test1'],
            title: 'leak test',
          },
          draft: true,
          overrideAccess: true,
        })

        // Find versions and restore the original (oldest) version
        const versions = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: { parent: { equals: doc.id } },
        })

        const originalVersion = versions.docs[versions.docs.length - 1]

        await nextbase.restoreVersion({
          id: originalVersion!.id,
          collection: draftCollectionSlug,
          overrideAccess: true,
        })

        const restored = await nextbase.findByID({
          id: doc.id,
          collection: draftCollectionSlug,
          draft: true,
          overrideAccess: true,
        })

        // Top-level fields should NOT have leaked from the updated version
        expect(restored.radio).toBeFalsy()
        expect(restored.select).toEqual([])

        // Block sub-fields should NOT have leaked either
        expect(restored.blocksField?.[0]!.localized).toBeFalsy()
        expect(restored.blocksField?.[0]!.text).toBe('original-text')
      })
    })

    test('should restore published version with correct data', async ({ nextbase }) => {
      // create a post
      const originalPost = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          _status: 'published',
          description: 'description',
          title: 'v1',
        },
        overrideAccess: true,
      })

      // update the post
      await nextbase.update({
        id: originalPost.id,
        collection: draftCollectionSlug,
        data: {
          _status: 'published',
          title: 'v2',
        },
        draft: true,
        overrideAccess: true,
      })

      // get the version id of the original draft
      const versions = await nextbase.findVersions({
        collection: draftCollectionSlug,
        overrideAccess: true,
        where: {
          parent: {
            equals: originalPost.id,
          },
        },
      })

      // restore the version
      const versionToRestore = versions.docs[versions.docs.length - 1]
      const restoredVersion = await nextbase.restoreVersion({
        id: versionToRestore!.id,
        collection: draftCollectionSlug,
        overrideAccess: true,
      })

      // get the latest draft
      const latestDraft = await nextbase.findByID({
        id: originalPost.id,
        collection: draftCollectionSlug,
        draft: true,
        overrideAccess: true,
      })

      // assert it has the original post content
      expect(latestDraft.title).toStrictEqual('v1')
      expect(restoredVersion.title).toStrictEqual('v1')
    })

    test('should restore a published version when required localized fields are empty in a non-default locale', async ({
      nextbase,
    }) => {
      const originalPost = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          _status: 'published',
          description: 'description v1',
          title: 'title v1 en',
        },
        overrideAccess: true,
      })

      await nextbase.update({
        id: originalPost.id,
        collection: draftCollectionSlug,
        data: {
          _status: 'published',
          description: 'description v2',
          title: 'title v2 en',
        },
        draft: true,
        overrideAccess: true,
      })

      const versions = await nextbase.findVersions({
        collection: draftCollectionSlug,
        overrideAccess: true,
        where: {
          parent: {
            equals: originalPost.id,
          },
        },
      })

      const oldestVersion = versions.docs[versions.docs.length - 1]

      const restoredVersion = await nextbase.restoreVersion({
        id: oldestVersion!.id,
        collection: draftCollectionSlug,
        fallbackLocale: false,
        locale: 'de',
        overrideAccess: true,
      })

      expect(restoredVersion.id).toStrictEqual(originalPost.id)
    })

    test('findVersions - pagination should work correctly', async ({ nextbase }) => {
      const post = await nextbase.create({
        collection: draftCollectionSlug,
        data: { description: 'a', title: 'title' },
        overrideAccess: true,
      })
      for (let i = 0; i < 100; i++) {
        await nextbase.update({
          id: post.id,
          collection: draftCollectionSlug,
          data: {},
          overrideAccess: true,
        })
      }
      const res = await nextbase.findVersions({
        collection: draftCollectionSlug,
        overrideAccess: true,
        where: { parent: { equals: post.id } },
      })
      expect(res.totalDocs).toBe(101)
      expect(res.docs).toHaveLength(10)
      const resPaginationFalse = await nextbase.findVersions({
        collection: draftCollectionSlug,
        overrideAccess: true,
        pagination: false,
        where: { parent: { equals: post.id } },
      })

      expect(resPaginationFalse.docs).toHaveLength(101)
      expect(resPaginationFalse.totalDocs).toBe(101)

      const resPaginationFalseLimit0 = await nextbase.findVersions({
        collection: draftCollectionSlug,
        limit: 0,
        overrideAccess: true,
        pagination: false,
        where: { parent: { equals: post.id } },
      })
      expect(resPaginationFalseLimit0.docs).toHaveLength(101)
      expect(resPaginationFalseLimit0.totalDocs).toBe(101)
    })

    test.describe('Update', () => {
      test.afterEach(async ({ nextbase }) => {
        await cleanupDocuments({
          collectionSlugs: [draftCollectionSlug, autosaveCollectionSlug],
          nextbase,
        })
      })

      test('should allow a draft to be patched', async ({ nextbase }) => {
        const originalTitle = 'Here is a published post'

        const originalPublishedPost = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: {
            _status: 'published',
            description: 'kjnjyhbbdsfseankuhsjsfghb',
            title: originalTitle,
          },
          overrideAccess: true,
        })

        const patchedTitle = 'Here is a draft post with a patched title'

        await nextbase.update({
          id: originalPublishedPost.id,
          collection: autosaveCollectionSlug,
          data: {
            _status: 'draft',
            title: patchedTitle,
          },
          draft: true,
          locale: 'en',
          overrideAccess: true,
        })

        const spanishTitle = 'es title'

        // second update to existing draft
        await nextbase.update({
          id: originalPublishedPost.id,
          collection: autosaveCollectionSlug,
          data: {
            _status: 'draft',
            title: spanishTitle,
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        const publishedPost = await nextbase.findByID({
          id: originalPublishedPost.id,
          collection: autosaveCollectionSlug,
          overrideAccess: true,
        })

        const draftPost = await nextbase.findByID({
          id: originalPublishedPost.id,
          collection: autosaveCollectionSlug,
          draft: true,
          locale: 'all',
          overrideAccess: true,
        })

        expect(publishedPost.title).toBe(originalTitle)
        expect(draftPost.title.en).toBe(patchedTitle)
        expect(draftPost.title.es).toBe(spanishTitle)
      })

      test('should have correct updatedAt timestamps when saving drafts', async ({ nextbase }) => {
        const created = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'desc',
            title: 'title',
          },
          draft: true,
          overrideAccess: true,
        })

        await wait(10)

        const updated = await nextbase.update({
          id: created.id,
          collection: draftCollectionSlug,
          data: {
            title: 'updated title',
          },
          draft: true,
          overrideAccess: true,
        })

        const createdUpdatedAt = new Date(created.updatedAt)
        const updatedUpdatedAt = new Date(updated.updatedAt)

        expect(Number(updatedUpdatedAt)).toBeGreaterThan(Number(createdUpdatedAt))
      })

      test('should have correct updatedAt timestamps when saving drafts with autosave', async ({
        nextbase,
      }) => {
        const created = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'desc',
            title: 'title',
          },
          draft: true,
          overrideAccess: true,
        })

        await wait(10)

        const updated = await nextbase.update({
          id: created.id,
          autosave: true,
          collection: draftCollectionSlug,
          data: {
            title: 'updated title',
          },
          draft: true,
          overrideAccess: true,
        })

        const createdUpdatedAt = new Date(created.updatedAt)
        const updatedUpdatedAt = new Date(updated.updatedAt)

        expect(Number(updatedUpdatedAt)).toBeGreaterThan(Number(createdUpdatedAt))
      })

      test('should update correct version at doc that has hasMany field when saving with autosave', async ({
        nextbase,
      }) => {
        const firstDocTag: AutosaveMultiSelectPost['tag'] = ['blog', 'essay']
        const doc = await nextbase.create({
          collection: autosaveWithMultiSelectCollectionSlug,
          data: {
            _status: 'published',
            tag: firstDocTag,
            title: 'title 1',
          },
          draft: false,
          overrideAccess: true,
        })
        await nextbase.update({
          id: doc.id,
          autosave: true,
          collection: autosaveWithMultiSelectCollectionSlug,
          data: {
            tag: firstDocTag,
            title: 'title 2',
          },
          draft: true,
          overrideAccess: true,
        })

        const doc2 = await nextbase.create({
          collection: autosaveWithMultiSelectCollectionSlug,
          data: {
            _status: 'published',
            tag: ['blog'],
            title: 'title 1-2',
          },
          draft: false,
          overrideAccess: true,
        })

        await nextbase.update({
          id: doc2.id,
          autosave: true,
          collection: autosaveWithMultiSelectCollectionSlug,
          data: {
            tag: ['blog'],
            title: 'title 2-2',
          },
          draft: true,
          overrideAccess: true,
        })
        await nextbase.update({
          id: doc2.id,
          autosave: true,
          collection: autosaveWithMultiSelectCollectionSlug,
          data: {
            tag: ['blog'],
            title: 'title 3-2',
          },
          draft: true,
          overrideAccess: true,
        })

        const lastDocVersion = await nextbase.findVersions({
          collection: autosaveWithMultiSelectCollectionSlug,
          limit: 1,
          overrideAccess: true,
          where: {
            parent: {
              equals: doc.id,
            },
          },
        })
        expect(lastDocVersion.docs[0]?.version.tag).toEqual(firstDocTag)

        await cleanupDocuments({
          collectionSlugs: [autosaveWithMultiSelectCollectionSlug],
          nextbase,
        })
      })

      test('should save draft with hasMany select nested two array levels deep', async ({
        nextbase,
      }) => {
        const doc = await nextbase.create({
          collection: nestedArraySelectCollectionSlug,
          data: {},
          overrideAccess: true,
        })

        const updated = await nextbase.update({
          id: doc.id,
          collection: nestedArraySelectCollectionSlug,
          data: {
            outer: [{ inner: [{ days: ['monday'] }] }],
          },
          draft: true,
          overrideAccess: true,
        })

        expect(updated.outer?.[0]?.inner?.[0]?.days).toEqual(['monday'])

        await cleanupDocuments({
          collectionSlugs: [nestedArraySelectCollectionSlug],
          nextbase,
        })
      })

      test('should validate when publishing with the draft arg', async ({ nextbase }) => {
        // no title (not valid for publishing)
        const doc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'desc',
          },
          draft: true,
          overrideAccess: true,
        })

        await expect(
          nextbase.update({
            id: doc.id,
            collection: draftCollectionSlug,
            data: { _status: 'published' },
            draft: true,
            overrideAccess: true,
          }),
        ).rejects.toThrow(ValidationError)

        // succeeds but returns zero docs updated, with an error
        const updateManyResult = await nextbase.update({
          collection: draftCollectionSlug,
          data: { _status: 'published' },
          draft: true,
          overrideAccess: true,
          where: {
            id: { equals: doc.id },
          },
        })

        expect(updateManyResult.docs).toHaveLength(0)
        expect(updateManyResult.errors).toStrictEqual([
          { id: doc.id, isPublic: true, message: 'The following field is invalid: Group > Title' },
        ])
      })

      test('should update with autosave: true', async ({ nextbase }) => {
        // Save a draft
        const { id } = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: { _status: 'draft', description: 'some-description', title: 'my-title' },
          draft: true,
          overrideAccess: true,
        })

        // Autosave the same draft, calls db.updateVersion
        const updated1 = await nextbase.update({
          id,
          autosave: true,
          collection: autosaveCollectionSlug,
          data: {
            title: 'new-title',
          },
          draft: true,
          overrideAccess: true,
        })

        const versionsCount = await nextbase.countVersions({
          collection: autosaveCollectionSlug,
          overrideAccess: true,
          where: {
            parent: {
              equals: id,
            },
          },
        })

        // This should not create a new version
        const updated2 = await nextbase.update({
          id,
          autosave: true,
          collection: autosaveCollectionSlug,
          data: {
            title: 'new-title-2',
          },
          draft: true,
          overrideAccess: true,
        })

        const versionsCountAfter = await nextbase.countVersions({
          collection: autosaveCollectionSlug,
          overrideAccess: true,
          where: {
            parent: {
              equals: id,
            },
          },
        })

        expect(versionsCount.totalDocs).toBe(versionsCountAfter.totalDocs)
        expect(updated1.id).toBe(id)
        expect(updated1.title).toBe('new-title')

        expect(updated2.id).toBe(id)
        expect(updated2.title).toBe('new-title-2')

        await cleanupDocuments({
          collectionSlugs: [autosaveCollectionSlug],
          nextbase,
        })
      })
    })

    test.describe('Update Many', () => {
      test.afterEach(async ({ nextbase }) => {
        await cleanupDocuments({
          collectionSlugs: [draftCollectionSlug],
          nextbase,
        })
      })

      test('should update many using drafts', async ({ nextbase }) => {
        const doc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'published',
            description: 'description to bulk update',
            title: 'initial value',
          },
          overrideAccess: true,
        })

        await nextbase.update({
          id: doc.id,
          collection: draftCollectionSlug,
          data: {
            title: 'updated title',
          },
          draft: true,
          overrideAccess: true,
        })

        // bulk publish
        const updated = await nextbase.update({
          collection: draftCollectionSlug,
          data: {
            _status: 'published',
            description: 'updated description',
          },
          draft: true,
          overrideAccess: true,
          where: {
            id: {
              in: [doc.id],
            },
          },
        })

        const updatedDoc = updated.docs?.[0]

        // get the published doc
        const findResult = await nextbase.find({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: {
            id: { equals: doc.id },
          },
        })

        const findDoc = findResult.docs?.[0]

        expect(updatedDoc.description).toStrictEqual('updated description')
        expect(updatedDoc.title).toStrictEqual('updated title')
        expect(findDoc.title).toStrictEqual('updated title')
        expect(findDoc.description).toStrictEqual('updated description')
      })
    })

    test.describe('Delete', () => {
      test('should delete drafts', async ({ nextbase }) => {
        const postToDelete = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: {
            _status: 'draft',
            description: 'description',
            title: 'title to delete',
          },
          overrideAccess: true,
        })

        const drafts = await nextbase.db.queryDrafts({
          collection: autosaveCollectionSlug,
          where: {
            parent: {
              equals: postToDelete.id,
            },
          },
        })

        await nextbase.delete({
          collection: autosaveCollectionSlug,
          overrideAccess: true,
          where: {
            id: { equals: postToDelete.id },
          },
        })

        const result = await nextbase.db.queryDrafts({
          collection: autosaveCollectionSlug,
          where: {
            parent: {
              in: drafts.docs.map(({ id }) => id),
            },
            // appendVersionToQueryKey,
          },
        })

        expect(result.docs).toHaveLength(0)

        await cleanupDocuments({
          collectionSlugs: [autosaveCollectionSlug],
          nextbase,
        })
      })
    })

    test.describe('Draft Count', () => {
      test.afterEach(async ({ nextbase }) => {
        await cleanupDocuments({
          collectionSlugs: [draftCollectionSlug],
          nextbase,
        })
      })

      test('creates proper number of drafts', async ({ nextbase }) => {
        const originalDraft = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'draft',
            description: 'A',
            title: 'A',
          },
          draft: true,
          overrideAccess: true,
        })

        await nextbase.update({
          id: originalDraft.id,
          collection: draftCollectionSlug,
          data: {
            _status: 'draft',
            description: 'B',
            title: 'B',
          },
          draft: true,
          overrideAccess: true,
        })

        await nextbase.update({
          id: originalDraft.id,
          collection: draftCollectionSlug,
          data: {
            _status: 'draft',
            description: 'C',
            title: 'C',
          },
          draft: true,
          overrideAccess: true,
        })

        const mostRecentDraft = await nextbase.findByID({
          id: originalDraft.id,
          collection: draftCollectionSlug,
          draft: true,
          overrideAccess: true,
        })

        expect(mostRecentDraft.title).toStrictEqual('C')

        const versions = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: {
            parent: {
              equals: originalDraft.id,
            },
          },
        })

        expect(versions.docs).toHaveLength(3)
      })
    })

    test.describe('Unpublish', () => {
      test.afterEach(async ({ nextbase }) => {
        await cleanupDocuments({
          collectionSlugs: [draftCollectionSlug],
          nextbase,
        })
      })

      test('should not create a new version when unpublishing a collection document', async ({
        nextbase,
      }) => {
        const doc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'published',
            description: 'test',
            title: 'unpublish test',
          },
          overrideAccess: true,
        })

        const initialVersions = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: { parent: { equals: doc.id } },
        })

        expect(initialVersions.docs).toHaveLength(1)
        expect(initialVersions.docs[0].version._status).toBe('published')

        const unpublished = await nextbase.update({
          id: doc.id,
          collection: draftCollectionSlug,
          data: { _status: 'draft' },
          overrideAccess: true,
          unpublishAllLocales: true,
        })

        expect(unpublished._status).toBe('draft')

        const afterVersions = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: { parent: { equals: doc.id } },
        })

        expect(afterVersions.docs).toHaveLength(1)
        expect(afterVersions.docs[0].version._status).toBe('draft')
      })

      test('should not create a new version when unpublishing a global', async ({ nextbase }) => {
        await nextbase.updateGlobal({
          slug: draftGlobalSlug,
          data: { _status: 'published', title: 'unpublish global test' },
          overrideAccess: true,
        })

        const initialVersions = await nextbase.findGlobalVersions({
          slug: draftGlobalSlug,
          overrideAccess: true,
        })

        const initialCount = initialVersions.docs.length

        await nextbase.updateGlobal({
          slug: draftGlobalSlug,
          data: { _status: 'draft' },
          overrideAccess: true,
          unpublishAllLocales: true,
        })

        const afterVersions = await nextbase.findGlobalVersions({
          slug: draftGlobalSlug,
          overrideAccess: true,
        })

        expect(afterVersions.docs).toHaveLength(initialCount)
        expect(afterVersions.docs[0].version._status).toBe('draft')

        await cleanupGlobal({ globalSlug: draftGlobalSlug, nextbase })
      })

      test('should update main table _status to draft when unpublishing', async ({ nextbase }) => {
        const doc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'published',
            description: 'test',
            title: 'main table unpublish test',
          },
          overrideAccess: true,
        })

        await nextbase.update({
          id: doc.id,
          collection: draftCollectionSlug,
          data: { _status: 'draft' },
          overrideAccess: true,
          unpublishAllLocales: true,
        })

        const found = await nextbase.findByID({
          id: doc.id,
          collection: draftCollectionSlug,
          draft: false,
          overrideAccess: true,
        })

        expect(found._status).toBe('draft')
      })

      test('should unpublish a collection document with localized required fields from a non-default locale', async ({
        nextbase,
      }) => {
        const doc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'published',
            description: 'test',
            title: 'unpublish localized test',
          },
          locale: 'en',
          overrideAccess: true,
        })

        const unpublished = await nextbase.update({
          id: doc.id,
          collection: draftCollectionSlug,
          data: { _status: 'draft' },
          locale: 'es',
          overrideAccess: true,
          unpublishAllLocales: true,
        })

        expect(unpublished._status).toBe('draft')

        await nextbase.delete({ id: doc.id, collection: draftCollectionSlug, overrideAccess: true })
      })

      test('should unpublish a global with localized required fields from a non-default locale', async ({
        nextbase,
      }) => {
        await nextbase.updateGlobal({
          slug: draftGlobalSlug,
          data: { _status: 'published', title: 'unpublish global localized test' },
          locale: 'en',
          overrideAccess: true,
        })

        const unpublished = await nextbase.updateGlobal({
          slug: draftGlobalSlug,
          data: { _status: 'draft' },
          fallbackLocale: false,
          locale: 'es',
          overrideAccess: true,
          unpublishAllLocales: true,
        })

        expect(unpublished._status).toBe('draft')

        await cleanupGlobal({ globalSlug: draftGlobalSlug, nextbase })
      })

      test('should validate submitted collection fields when unpublishing', async ({ nextbase }) => {
        const doc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'published',
            description: 'Valid description',
            title: 'Validate collection unpublish',
          },
          overrideAccess: true,
        })

        try {
          await expect(
            nextbase.update({
              id: doc.id,
              collection: draftCollectionSlug,
              data: {
                _status: 'draft',
                description: '',
              },
              overrideAccess: true,
              unpublishAllLocales: true,
            }),
          ).rejects.toThrow(ValidationError)
        } finally {
          await nextbase.delete({
            id: doc.id,
            collection: draftCollectionSlug,
            overrideAccess: true,
          })
        }
      })

      test('should validate submitted dotted field paths when unpublishing', async ({
        nextbase,
      }) => {
        const doc = await nextbase.create({
          collection: errorOnUnpublishSlug,
          data: {
            _status: 'published',
            group: {
              textInGroup: 'Valid nested value',
            },
            title: 'Validate nested collection unpublish',
          },
          overrideAccess: true,
        })

        try {
          await expect(
            nextbase.update({
              id: doc.id,
              collection: errorOnUnpublishSlug,
              data: {
                _status: 'draft',
                // @ts-expect-error dotted field paths are accepted at runtime
                'group.textInGroup': '',
              },
              overrideAccess: true,
              unpublishAllLocales: true,
            }),
          ).rejects.toThrow(ValidationError)
        } finally {
          await nextbase.delete({
            id: doc.id,
            collection: errorOnUnpublishSlug,
            overrideAccess: true,
          })
        }
      })

      test('should validate submitted global fields when unpublishing', async ({ nextbase }) => {
        await nextbase.updateGlobal({
          slug: draftGlobalSlug,
          data: {
            _status: 'published',
            title: 'Validate global unpublish',
          },
          overrideAccess: true,
        })

        try {
          await expect(
            nextbase.updateGlobal({
              slug: draftGlobalSlug,
              data: {
                _status: 'draft',
                title: '',
              },
              overrideAccess: true,
              unpublishAllLocales: true,
            }),
          ).rejects.toThrow(ValidationError)
        } finally {
          await cleanupGlobal({ globalSlug: draftGlobalSlug, nextbase })
        }
      })
    })

    test.describe('Draft Types', () => {
      test.afterEach(async ({ nextbase }) => {
        await cleanupDocuments({
          collectionSlugs: [draftCollectionSlug],
          nextbase,
        })
      })

      test('should allow creating drafts without required fields', async ({ nextbase }) => {
        // This test validates that when draft: true is set, required fields become optional
        // TypeScript should not complain about missing 'description' field even though it's required
        const draft = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            title: 'Draft without description',
            // description is required but omitted - should work with draft: true
          },
          draft: true,
          overrideAccess: true,
        })

        expect(draft.title).toBe('Draft without description')
        // Different databases return null vs undefined for missing fields
        expect(draft.description).toBeFalsy()
        expect(draft._status).toBe('draft')
      })

      test('should require all required fields when draft is false', async ({ nextbase }) => {
        // This validates that required fields are still enforced when draft is false
        await expect(
          // @ts-expect-error - description is required when not creating a draft
          nextbase.create({
            collection: draftCollectionSlug,
            data: {
              title: 'Published without description',
            },
            draft: false,
            overrideAccess: true,
          }),
        ).rejects.toThrow(ValidationError)
      })

      test('should require all required fields when draft is not specified', async ({
        nextbase,
      }) => {
        // This validates that required fields are still enforced when draft option is omitted
        await expect(
          // @ts-expect-error - description is required when draft option is not specified
          nextbase.create({
            collection: draftCollectionSlug,
            data: {
              title: 'Post without description',
            },
            overrideAccess: true,
          }),
        ).rejects.toThrow(ValidationError)
      })

      test('should allow all fields to be optional with draft: true', async ({ nextbase }) => {
        // Test that even fields nested in groups can be omitted
        const draft = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            // Both title and description are required but omitted
          },
          draft: true,
          overrideAccess: true,
        })

        expect(draft._status).toBe('draft')
        // Different databases return null vs undefined for missing fields
        expect(draft.title).toBeFalsy()
        expect(draft.description).toBeFalsy()
      })
    })

    test.describe('Max Versions', () => {
      // create 2 documents with 3 versions each
      // expect 2 documents with 2 versions each
      test('retains correct versions', async ({ nextbase }) => {
        // doc1 - v1
        const doc1 = await nextbase.create({
          collection: versionCollectionSlug,
          data: {
            description: 'A',
            title: 'A',
          },
          overrideAccess: true,
        })
        // v2
        await nextbase.update({
          id: doc1.id,
          collection: versionCollectionSlug,
          data: {
            description: 'B',
            title: 'B',
          },
          overrideAccess: true,
        })
        // v3
        await nextbase.update({
          id: doc1.id,
          collection: versionCollectionSlug,
          data: {
            description: 'C',
            title: 'C',
          },
          overrideAccess: true,
        })

        // doc2 - v1
        const doc2 = await nextbase.create({
          collection: versionCollectionSlug,
          data: {
            description: 'D',
            title: 'D',
          },
          overrideAccess: true,
        })
        // v2
        await nextbase.update({
          id: doc2.id,
          collection: versionCollectionSlug,
          data: {
            description: 'E',
            title: 'E',
          },
          overrideAccess: true,
        })
        // v3
        await nextbase.update({
          id: doc2.id,
          collection: versionCollectionSlug,
          data: {
            description: 'F',
            title: 'F',
          },
          overrideAccess: true,
        })

        const doc1Versions = await nextbase.findVersions({
          collection: versionCollectionSlug,
          overrideAccess: true,
          sort: '-updatedAt',
          where: {
            parent: {
              equals: doc1.id,
            },
          },
        })

        const doc2Versions = await nextbase.findVersions({
          collection: versionCollectionSlug,
          overrideAccess: true,
          sort: '-updatedAt',
          where: {
            parent: {
              equals: doc2.id,
            },
          },
        })

        // correctly retains 2 documents in the versions collection
        expect(doc1Versions.totalDocs).toStrictEqual(2)
        // correctly retains the most recent 2 versions
        expect(doc1Versions.docs[1].version.title).toStrictEqual('B')

        // correctly retains 2 documents in the versions collection
        expect(doc2Versions.totalDocs).toStrictEqual(2)
        // correctly retains the most recent 2 versions
        expect(doc2Versions.docs[1].version.title).toStrictEqual('E')

        const docs = await nextbase.find({
          collection: versionCollectionSlug,
          overrideAccess: true,
        })

        // correctly retains 2 documents in the actual collection
        expect(docs.totalDocs).toStrictEqual(2)

        await cleanupDocuments({
          collectionSlugs: [versionCollectionSlug],
          nextbase,
        })
      })
    })

    test.describe('Race conditions', () => {
      test('should keep latest true with parallel writes', async ({ nextbase }) => {
        const doc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'A',
            title: 'A',
          },
          overrideAccess: true,
        })

        const writeAmount = 100

        const promises = Array.from({ length: writeAmount }, async (_, i) => {
          return new Promise((resolve) => {
            // Add latency so updates aren't immediate after each other but still in parallel
            setTimeout(() => {
              nextbase
                .update({
                  id: doc.id,
                  collection: draftCollectionSlug,
                  data: {},
                  draft: true,
                  overrideAccess: true,
                })
                .then(resolve)
                .catch(resolve)
            }, i * 5)
          })
        })

        await Promise.all(promises)

        const { docs } = await nextbase.findVersions({
          collection: draftCollectionSlug,
          overrideAccess: true,
          where: {
            and: [
              {
                parent: {
                  equals: doc.id,
                },
              },
              {
                latest: {
                  equals: true,
                },
              },
            ],
          },
        })

        expect(docs[0]).toBeDefined()

        await cleanupDocuments({
          collectionSlugs: [draftCollectionSlug],
          nextbase,
        })
      })

      test('should fall back to creating a new version when updateVersion fails due to a concurrent write', async ({
        nextbase,
      }) => {
        const doc = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: { _status: 'draft', title: 'original' },
          draft: true,
          overrideAccess: true,
        })

        // Establish an existing autosave version so updateLatestVersion has something to update
        await nextbase.update({
          id: doc.id,
          autosave: true,
          collection: autosaveCollectionSlug,
          data: { title: 'first autosave' },
          draft: true,
          overrideAccess: true,
        })

        const spy = vi
          .spyOn(nextbase.db, 'updateVersion')
          .mockRejectedValueOnce(new Error('concurrent update conflict'))

        // Should not throw — updateLatestVersion catches the error and saveVersion falls back to createVersion
        const result = await nextbase.update({
          id: doc.id,
          autosave: true,
          collection: autosaveCollectionSlug,
          data: { title: 'second autosave' },
          draft: true,
          overrideAccess: true,
        })

        spy.mockRestore()

        expect(result.title).toBe('second autosave')

        // A new version was created as fallback instead of the in-place update
        const { totalDocs } = await nextbase.countVersions({
          collection: autosaveCollectionSlug,
          overrideAccess: true,
          where: { parent: { equals: doc.id } },
        })

        // create → 1 version, first autosave updates in place → still 1 version on autosave collection (it creates a new autosave),
        // second autosave failed update → fell back to create → one extra version
        expect(totalDocs).toBeGreaterThan(1)

        await cleanupDocuments({
          collectionSlugs: [autosaveCollectionSlug],
          nextbase,
        })
      })

      test('should propagate the error when createVersion also fails', async ({ nextbase }) => {
        const doc = await nextbase.create({
          collection: autosaveCollectionSlug,
          data: { _status: 'draft', title: 'original' },
          draft: true,
          overrideAccess: true,
        })

        const updateVersionSpy = vi
          .spyOn(nextbase.db, 'updateVersion')
          .mockRejectedValueOnce(new Error('concurrent update conflict'))
        const createVersionSpy = vi
          .spyOn(nextbase.db, 'createVersion')
          .mockRejectedValueOnce(new Error('database connection lost'))

        await expect(
          nextbase.update({
            id: doc.id,
            autosave: true,
            collection: autosaveCollectionSlug,
            data: { title: 'will fail' },
            draft: true,
            overrideAccess: true,
          }),
        ).rejects.toThrow('database connection lost')

        updateVersionSpy.mockRestore()
        createVersionSpy.mockRestore()

        await cleanupDocuments({
          collectionSlugs: [autosaveCollectionSlug],
          nextbase,
        })
      })
    })
  })

  test.describe('Upload Collections with Drafts', () => {
    const uploadedFilenames: string[] = []
    const uploadStaticDir = path.resolve(dirname, './collections/uploads-draft')

    test.afterEach(async ({ nextbase }) => {
      await cleanupDocuments({
        collectionSlugs: [draftWithUploadCollectionSlug],
        nextbase,
      })

      for (const filename of uploadedFilenames) {
        const filePath = path.resolve(uploadStaticDir, filename)
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath)
        }
      }
      uploadedFilenames.length = 0
    })

    test('should not modify the published document when saving a draft with a new file', async ({
      nextbase,
    }) => {
      const imageFile = await getFileByPath(path.resolve(dirname, './image.jpg'))

      imageFile.name = 'original-published.jpg'

      const publishedDoc = await nextbase.create({
        collection: draftWithUploadCollectionSlug,
        data: {
          _status: 'published',
          alt: 'Original image',
        },
        file: imageFile,
        overrideAccess: true,
      })

      uploadedFilenames.push(publishedDoc.filename)
      expect(publishedDoc._status).toBe('published')

      const draftImageFile = await getFileByPath(path.resolve(dirname, './image.png'))

      draftImageFile.name = 'new-draft-file.png'

      await nextbase.update({
        id: publishedDoc.id,
        collection: draftWithUploadCollectionSlug,
        data: {
          _status: 'draft',
          alt: 'Updated in draft',
        },
        draft: true,
        file: draftImageFile,
        overrideAccess: true,
      })

      const mainDoc = await nextbase.findByID({
        id: publishedDoc.id,
        collection: draftWithUploadCollectionSlug,
        overrideAccess: true,
      })

      const draftDoc = await nextbase.findByID({
        id: publishedDoc.id,
        collection: draftWithUploadCollectionSlug,
        draft: true,
        overrideAccess: true,
      })

      uploadedFilenames.push(draftDoc.filename)

      expect(mainDoc._status).toBe('published')
      expect(mainDoc.filename).toBe(publishedDoc.filename)
      expect(mainDoc.alt).toBe('Original image')

      expect(draftDoc._status).toBe('draft')
      expect(draftDoc.alt).toBe('Updated in draft')
      expect(draftDoc.filename).not.toBe(publishedDoc.filename)
    })

    test('should not delete the published file from disk when saving a draft with a new file', async ({
      nextbase,
    }) => {
      const imageFile = await getFileByPath(path.resolve(dirname, './image.jpg'))

      imageFile.name = 'published-file-disk-check.jpg'

      const publishedDoc = await nextbase.create({
        collection: draftWithUploadCollectionSlug,
        data: {
          _status: 'published',
          alt: 'Published image',
        },
        file: imageFile,
        overrideAccess: true,
      })

      uploadedFilenames.push(publishedDoc.filename)

      const publishedFilePath = path.resolve(uploadStaticDir, publishedDoc.filename)

      expect(fs.existsSync(publishedFilePath)).toBe(true)

      const draftImageFile = await getFileByPath(path.resolve(dirname, './image.png'))

      draftImageFile.name = 'replacement-draft-file.png'

      await nextbase.update({
        id: publishedDoc.id,
        collection: draftWithUploadCollectionSlug,
        data: {
          _status: 'draft',
          alt: 'Draft with new file',
        },
        draft: true,
        file: draftImageFile,
        overrideAccess: true,
      })

      const draftDoc = await nextbase.findByID({
        id: publishedDoc.id,
        collection: draftWithUploadCollectionSlug,
        draft: true,
        overrideAccess: true,
      })

      uploadedFilenames.push(draftDoc.filename)

      expect(fs.existsSync(publishedFilePath)).toBe(true)
    })

    test('should correctly publish a draft with a new file using the PublishMany pattern', async ({
      nextbase,
    }) => {
      const imageFile = await getFileByPath(path.resolve(dirname, './image.jpg'))

      imageFile.name = 'publish-many-original.jpg'

      const publishedDoc = await nextbase.create({
        collection: draftWithUploadCollectionSlug,
        data: {
          _status: 'published',
          alt: 'Original',
        },
        file: imageFile,
        overrideAccess: true,
      })

      uploadedFilenames.push(publishedDoc.filename)

      const draftImageFile = await getFileByPath(path.resolve(dirname, './image.png'))

      draftImageFile.name = 'publish-many-draft.png'

      await nextbase.update({
        id: publishedDoc.id,
        collection: draftWithUploadCollectionSlug,
        data: {
          _status: 'draft',
          alt: 'Draft version',
        },
        draft: true,
        file: draftImageFile,
        overrideAccess: true,
      })

      const draftDoc = await nextbase.findByID({
        id: publishedDoc.id,
        collection: draftWithUploadCollectionSlug,
        draft: true,
        overrideAccess: true,
      })

      uploadedFilenames.push(draftDoc.filename)

      await nextbase.update({
        collection: draftWithUploadCollectionSlug,
        data: {
          _status: 'published',
        },
        draft: true,
        overrideAccess: true,
        where: {
          id: { equals: publishedDoc.id },
        },
      })

      const republishedDoc = await nextbase.findByID({
        id: publishedDoc.id,
        collection: draftWithUploadCollectionSlug,
        overrideAccess: true,
      })

      expect(republishedDoc._status).toBe('published')
      expect(republishedDoc.filename).toBe(draftDoc.filename)
      expect(republishedDoc.alt).toBe('Draft version')
    })

    test('should create a draft when duplicating a published upload document with draft: true', async ({
      nextbase,
    }) => {
      const imageFile = await getFileByPath(path.resolve(dirname, './image.jpg'))

      imageFile.name = 'duplicate-source.jpg'

      const publishedDoc = await nextbase.create({
        collection: draftWithUploadCollectionSlug,
        data: {
          _status: 'published',
          alt: 'Original published',
        },
        file: imageFile,
        overrideAccess: true,
      })

      uploadedFilenames.push(publishedDoc.filename)
      expect(publishedDoc._status).toBe('published')

      const duplicatedDoc = await nextbase.create({
        collection: draftWithUploadCollectionSlug,
        data: {
          alt: 'Duplicated draft',
        },
        draft: true,
        duplicateFromID: publishedDoc.id,
        overrideAccess: true,
      })

      uploadedFilenames.push(duplicatedDoc.filename)

      expect(duplicatedDoc._status).toBe('draft')
    })
  })

  test.describe('Upload Collections with Drafts (cloud storage)', () => {
    test.afterEach(async ({ nextbase }) => {
      await cleanupDocuments({
        collectionSlugs: [draftWithUploadCloudStorageCollectionSlug],
        nextbase,
      })
      cloudStorageDeletedFilenames.length = 0
    })

    test('should not unpublish the main document when saving a draft with a new file', async ({
      nextbase,
    }) => {
      const imageFile = await getFileByPath(path.resolve(dirname, './image.jpg'))

      imageFile.name = 'cloud-original-published.jpg'

      const publishedDoc = await nextbase.create({
        collection: draftWithUploadCloudStorageCollectionSlug,
        data: {
          _status: 'published',
          alt: 'Original image',
        },
        file: imageFile,
        overrideAccess: true,
      })

      expect(publishedDoc._status).toBe('published')

      const draftImageFile = await getFileByPath(path.resolve(dirname, './image.png'))

      draftImageFile.name = 'cloud-new-draft-file.png'

      await nextbase.update({
        id: publishedDoc.id,
        collection: draftWithUploadCloudStorageCollectionSlug,
        data: {
          _status: 'draft',
          alt: 'Updated in draft',
        },
        draft: true,
        file: draftImageFile,
        overrideAccess: true,
      })

      const mainDoc = await nextbase.findByID({
        id: publishedDoc.id,
        collection: draftWithUploadCloudStorageCollectionSlug,
        overrideAccess: true,
      })

      const draftDoc = await nextbase.findByID({
        id: publishedDoc.id,
        collection: draftWithUploadCloudStorageCollectionSlug,
        draft: true,
        overrideAccess: true,
      })

      expect(mainDoc._status).toBe('published')
      expect(mainDoc.filename).toBe(publishedDoc.filename)
      expect(mainDoc.alt).toBe('Original image')

      expect(draftDoc._status).toBe('draft')
      expect(draftDoc.alt).toBe('Updated in draft')
      expect(draftDoc.filename).not.toBe(publishedDoc.filename)
    })

    test('should not delete the published file when saving a draft with a new file', async ({
      nextbase,
    }) => {
      const imageFile = await getFileByPath(path.resolve(dirname, './image.jpg'))

      imageFile.name = 'cloud-delete-published.jpg'

      const publishedDoc = await nextbase.create({
        collection: draftWithUploadCloudStorageCollectionSlug,
        data: {
          _status: 'published',
          alt: 'Original image',
        },
        file: imageFile,
        overrideAccess: true,
      })

      const draftImageFile = await getFileByPath(path.resolve(dirname, './image.png'))

      draftImageFile.name = 'cloud-delete-draft.png'

      await nextbase.update({
        id: publishedDoc.id,
        collection: draftWithUploadCloudStorageCollectionSlug,
        data: {
          _status: 'draft',
          alt: 'Updated in draft',
        },
        draft: true,
        file: draftImageFile,
        overrideAccess: true,
      })

      expect(cloudStorageDeletedFilenames).not.toContain(publishedDoc.filename)
    })

    test('should publish the draft file when the draft is later published', async ({ nextbase }) => {
      const imageFile = await getFileByPath(path.resolve(dirname, './image.jpg'))

      imageFile.name = 'cloud-publish-original.jpg'

      const publishedDoc = await nextbase.create({
        collection: draftWithUploadCloudStorageCollectionSlug,
        data: {
          _status: 'published',
          alt: 'Original',
        },
        file: imageFile,
        overrideAccess: true,
      })

      const draftImageFile = await getFileByPath(path.resolve(dirname, './image.png'))

      draftImageFile.name = 'cloud-publish-draft.png'

      await nextbase.update({
        id: publishedDoc.id,
        collection: draftWithUploadCloudStorageCollectionSlug,
        data: {
          _status: 'draft',
          alt: 'Draft version',
        },
        draft: true,
        file: draftImageFile,
        overrideAccess: true,
      })

      const draftDoc = await nextbase.findByID({
        id: publishedDoc.id,
        collection: draftWithUploadCloudStorageCollectionSlug,
        draft: true,
        overrideAccess: true,
      })

      const republishedDoc = await nextbase.update({
        id: publishedDoc.id,
        collection: draftWithUploadCloudStorageCollectionSlug,
        data: {
          _status: 'published',
        },
        draft: true,
        overrideAccess: true,
      })

      expect(republishedDoc._status).toBe('published')
      expect(republishedDoc.filename).toBe(draftDoc.filename)
      expect(republishedDoc.alt).toBe('Draft version')
    })

    test('should persist adapter metadata to the main document on a non-draft update', async ({
      nextbase,
    }) => {
      const imageFile = await getFileByPath(path.resolve(dirname, './image.jpg'))

      imageFile.name = 'cloud-normal-original.jpg'

      const publishedDoc = await nextbase.create({
        collection: draftWithUploadCloudStorageCollectionSlug,
        data: {
          _status: 'published',
          alt: 'Original',
        },
        file: imageFile,
        overrideAccess: true,
      })

      const newFile = await getFileByPath(path.resolve(dirname, './image.png'))

      newFile.name = 'cloud-normal-replacement.png'

      const updated = await nextbase.update({
        id: publishedDoc.id,
        collection: draftWithUploadCloudStorageCollectionSlug,
        data: {
          _status: 'published',
          alt: 'Replaced',
        },
        file: newFile,
        overrideAccess: true,
      })

      const mainDoc = await nextbase.findByID({
        id: publishedDoc.id,
        collection: draftWithUploadCloudStorageCollectionSlug,
        overrideAccess: true,
      })

      expect(mainDoc._status).toBe('published')
      expect(mainDoc.alt).toBe('Replaced')
      expect(mainDoc.filename).toBe(updated.filename)
    })
  })

  test.describe('Querying', () => {
    const originalTitle = 'original title'
    const updatedTitle1 = 'new title 1'
    const updatedTitle2 = 'new title 2'
    let firstDraft

    async function createPostWithVersions(
      { nextbase }: { nextbase: Nextbase },
      args?: { title?: string },
    ) {
      firstDraft = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          description: 'my description',
          radio: 'test',
          title: args?.title || originalTitle,
        },
        overrideAccess: true,
      })

      // This will be created in the `_draft-posts_versions` collection
      await nextbase.update({
        id: firstDraft.id,
        collection: draftCollectionSlug,
        data: {
          title: updatedTitle1,
        },
        draft: true,
        overrideAccess: true,
      })

      // This will be created in the `_draft-posts_versions` collection
      // and will be the newest draft, able to be queried on
      await nextbase.update({
        id: firstDraft.id,
        collection: draftCollectionSlug,
        data: {
          title: updatedTitle2,
        },
        draft: true,
        overrideAccess: true,
      })
    }

    test.beforeEach(async ({ nextbase }) => {
      await createPostWithVersions({ nextbase })
    })

    test.afterEach(async ({ nextbase }) => {
      await cleanupDocuments({
        collectionSlugs: [draftCollectionSlug],
        nextbase,
      })
    })

    test('should allow querying a draft doc from main collection', async ({ nextbase }) => {
      const findResults = await nextbase.find({
        collection: draftCollectionSlug,
        overrideAccess: true,
        where: {
          title: {
            equals: originalTitle,
          },
        },
      })

      expect(findResults.docs[0].title).toStrictEqual(originalTitle)
    })

    test('should return more than 10 `totalDocs`', async ({ nextbase }) => {
      const { id } = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          description: 'Description',
          title: 'Title',
        },
        overrideAccess: true,
      })

      const createVersions = async (int: number = 1) => {
        for (let i = 0; i < int; i++) {
          await nextbase.update({
            id,
            collection: draftCollectionSlug,
            data: {
              title: `Title ${i}`,
            },
            overrideAccess: true,
          })
        }
      }

      await createVersions(10)

      const findResults = await nextbase.findVersions({
        collection: draftCollectionSlug,
        overrideAccess: true,
        where: {
          parent: {
            equals: id,
          },
        },
      })

      expect(findResults.totalDocs).toBe(11)

      await cleanupDocuments({
        collectionSlugs: [draftCollectionSlug],
        nextbase,
      })
    })

    test('should not be able to query an old draft version with draft=true', async ({
      nextbase,
    }) => {
      const draftFindResults = await nextbase.find({
        collection: draftCollectionSlug,
        draft: true,
        overrideAccess: true,
        where: {
          title: {
            equals: updatedTitle1,
          },
        },
      })

      expect(draftFindResults.docs).toHaveLength(0)
    })

    test('should be able to query the newest draft version with draft=true', async ({
      nextbase,
    }) => {
      const draftFindResults = await nextbase.find({
        collection: draftCollectionSlug,
        draft: true,
        overrideAccess: true,
        where: {
          title: {
            equals: updatedTitle2,
          },
        },
      })

      expect(draftFindResults.docs[0].title).toStrictEqual(updatedTitle2)
    })

    test('should be able to query blockType fields with contains and draft=true', async ({
      nextbase,
    }) => {
      const matchingDraft = await createDraftDocument({
        blocksField: [
          {
            blockType: 'block',
            localized: null,
            text: 'Block',
          },
        ],
        collection: draftCollectionSlug,
        nextbase,
        title: 'draft block type query',
      })

      await createDraftDocument({
        blocksField: [],
        collection: draftCollectionSlug,
        nextbase,
        title: 'draft block type query 2',
      })

      const query = {
        'blocksField.blockType': {
          contains: 'block',
        },
      }

      const publishedFindResults = await nextbase.find({
        collection: draftCollectionSlug,
        overrideAccess: true,
        where: query,
      })

      expect(publishedFindResults.docs).toHaveLength(1)
      expect(publishedFindResults.docs.find(({ id }) => id === matchingDraft.id)).toBeDefined()

      const draftFindResults = await nextbase.find({
        collection: draftCollectionSlug,
        draft: true,
        overrideAccess: true,
        where: query,
      })

      expect(draftFindResults.docs).toHaveLength(1)
      expect(draftFindResults.docs.find(({ id }) => id === matchingDraft.id)).toBeDefined()
    })

    test("should not be able to query old drafts that don't match with draft=true", async ({
      nextbase,
    }) => {
      const draftFindResults = await nextbase.find({
        collection: draftCollectionSlug,
        draft: true,
        overrideAccess: true,
        where: {
          title: {
            equals: originalTitle,
          },
        },
      })

      expect(draftFindResults.docs).toHaveLength(0)
    })

    test('should be able to query by id with draft=true', async ({ nextbase }) => {
      await createPostWithVersions({ nextbase }, { title: 'different document' })
      const allDocs = await nextbase.find({
        collection: draftCollectionSlug,
        draft: true,
        overrideAccess: true,
      })

      expect(allDocs.docs).toHaveLength(2)

      const byID = await nextbase.find({
        collection: draftCollectionSlug,
        draft: true,
        overrideAccess: true,
        where: {
          id: {
            equals: firstDraft.id,
          },
        },
      })

      expect(byID.docs).toHaveLength(1)
    })

    test('should be able to query by id AND any other field with draft=true', async ({
      nextbase,
    }) => {
      await createPostWithVersions({ nextbase }, { title: 'title document 2' })
      const allDocs = await nextbase.find({
        collection: draftCollectionSlug,
        draft: true,
        overrideAccess: true,
        where: {
          title: {
            like: 'title',
          },
        },
      })

      expect(allDocs.docs).toHaveLength(2)

      const results = await nextbase.find({
        collection: draftCollectionSlug,
        draft: true,
        overrideAccess: true,
        where: {
          and: [
            {
              id: {
                not_in: allDocs.docs[0].id,
              },
            },
            {
              title: {
                like: 'title',
              },
            },
          ],
        },
      })

      expect(results.docs).toHaveLength(1)
    })
  })

  test.describe('Collections - GraphQL', () => {
    async function createAutoSavePostHelper(
      { restClient }: { restClient: RESTClient },
      {
        description,
        title,
      }: {
        description: string
        title: string
      },
    ): Promise<JsonObject> {
      const query = `mutation {
          createAutosavePost(data: {title: "${title}", description: "${description}"}) {
          id
          title
          description
          createdAt
          updatedAt
          _status
        }
      }`

      const result: JsonObject = await restClient
        .GRAPHQL_POST({
          body: JSON.stringify({ query }),
        })
        .then((res) => res.json())

      return result.data.createAutosavePost
    }

    async function updateAutoSavePostHelper(
      { nextbase }: { nextbase: Nextbase },
      { restClient }: { restClient: RESTClient },
      {
        id,
        title,
      }: {
        id: number | string
        title: string
      },
    ): Promise<JsonObject> {
      const query = `mutation {
          updateAutosavePost(id: ${formatGraphQLID({ nextbase }, id)}, data: {title: "${title}"}) {
          id
          title
          description
          createdAt
          updatedAt
          _status
        }
      }`

      const result: JsonObject = await restClient
        .GRAPHQL_POST({
          body: JSON.stringify({ query }),
        })
        .then((res) => res.json())

      return result.data.updateAutosavePost
    }

    async function getVersionByIDHelper(
      { nextbase }: { nextbase: Nextbase },
      { restClient }: { restClient: RESTClient },
      { id }: { id: number | string },
    ): Promise<JsonObject> {
      const query = `query {
          versionAutosavePost(id: ${formatGraphQLID({ nextbase }, id)}) {
          id
          createdAt
          updatedAt
          parent {
            id
          }
          version {
            title
          }
        }
      }`

      const result: JsonObject = await restClient
        .GRAPHQL_POST({
          body: JSON.stringify({ query }),
        })
        .then((res) => res.json())

      return result.data.versionAutosavePost
    }

    async function getLatestVersionByParentIDHelper(
      { nextbase }: { nextbase: Nextbase },
      { restClient }: { restClient: RESTClient },
      {
        parentID,
      }: {
        parentID: number | string
      },
    ): Promise<JsonObject> {
      const query = `query {
          versionsAutosavePosts(where: { AND: [{ parent: { equals: ${formatGraphQLID({ nextbase }, parentID)} } }, { latest: { equals: true } }] }) {
            docs {
              id
              parent {
                id
              }
              version {
                title
              }
            }
          }
        }`

      const result: JsonObject = await restClient
        .GRAPHQL_POST({
          body: JSON.stringify({ query }),
        })
        .then((res) => res.json())

      return result.data.versionsAutosavePosts.docs[0]
    }

    test.describe('Create', () => {
      test('should allow a new doc to be created with draft status', async ({ restClient }) => {
        const autosavePost = await createAutoSavePostHelper(
          { restClient },
          {
            description: 'other autosave description 2',
            title: 'Some other title 2',
          },
        )

        expect(autosavePost._status).toStrictEqual('draft')
      })
    })

    test.describe('Read', () => {
      const updatedTitle2 = 'updated title'
      let localPostID: number | string

      test.beforeAll(async ({ nextbaseInstance: nextbase, restClientInstance: restClient }) => {
        const post = await createAutoSavePostHelper(
          { restClient },
          {
            description: 'local autosave description',
            title: collectionGraphQLOriginalTitle,
          },
        )
        localPostID = post.id
      })

      test.afterAll(async ({ nextbaseInstance }) => {
        await cleanupDocuments({
          collectionSlugs: [autosaveCollectionSlug],
          nextbase: nextbaseInstance,
        })
      })

      test('should allow read of versions by version id', async ({ nextbase, restClient }) => {
        await updateAutoSavePostHelper(
          { nextbase },
          { restClient },
          {
            id: localPostID,
            title: updatedTitle2,
          },
        )
        const latestVersion = await getLatestVersionByParentIDHelper(
          { nextbase },
          { restClient },
          {
            parentID: localPostID,
          },
        )
        const versionPost = await getVersionByIDHelper(
          { nextbase },
          { restClient },
          {
            id: latestVersion.id,
          },
        )

        expect(versionPost.id).toBeDefined()
        expect(versionPost.parent.id).toStrictEqual(localPostID)
        expect(versionPost.version.title).toStrictEqual(updatedTitle2)
      })

      test('should allow read of versions by querying version content', async ({ restClient }) => {
        // language=graphQL
        const query = `query {
          versionsAutosavePosts(where: { version__title: {equals: "${collectionGraphQLOriginalTitle}" } }) {
            docs {
              id
              parent {
                id
              }
              version {
                title
              }
            }
          }
        }`

        const { data } = await restClient
          .GRAPHQL_POST({
            body: JSON.stringify({ query }),
          })
          .then((res) => res.json())

        const doc = data.versionsAutosavePosts.docs[0]

        expect(doc.id).toBeDefined()
        expect(doc.parent.id).toStrictEqual(localPostID)
        expect(doc.version.title).toStrictEqual(collectionGraphQLOriginalTitle)
      })
    })

    test.describe('Restore', () => {
      let postID: number | string
      let versionID: number | string
      test.beforeAll(async ({ restClientInstance: restClient }) => {
        const autosavePost = await createAutoSavePostHelper(
          { restClient },
          {
            description: 'autosave description for restore',
            title: collectionGraphQLOriginalTitle,
          },
        )
        postID = autosavePost.id
      })

      test.beforeEach(async ({ nextbase, restClient }) => {
        // modify the post to create a new version
        // language=graphQL
        const update = `mutation {
          updateAutosavePost(id: ${formatGraphQLID(
            { nextbase },
            postID,
          )}, data: {title: "${collectionGraphQLOriginalTitle}"}) {
            title
            updatedAt
            createdAt
          }
        }`
        await restClient.GRAPHQL_POST({
          body: JSON.stringify({ query: update }),
        })

        // language=graphQL
        const query = `query {
          versionsAutosavePosts(where: { parent: { equals: ${formatGraphQLID({ nextbase }, postID)} } }) {
            docs {
              id
            }
          }
        }`

        const { data } = await restClient
          .GRAPHQL_POST({
            body: JSON.stringify({ query }),
          })
          .then((res) => res.json())

        versionID = data.versionsAutosavePosts.docs[0].id
      })

      test.afterAll(async ({ nextbaseInstance }) => {
        await cleanupDocuments({
          collectionSlugs: [autosaveCollectionSlug],
          nextbase: nextbaseInstance,
        })
      })

      test('should allow a version to be restored through GraphQL', async ({
        nextbase,
        restClient,
      }) => {
        // Update it
        const update = `mutation {
          updateAutosavePost(id: ${formatGraphQLID({ nextbase }, postID)}, data: {title: "${'Wrong title'}"}) {
            title
            updatedAt
            createdAt
          }
        }`
        await restClient.GRAPHQL_POST({
          body: JSON.stringify({ query: update }),
        })

        // restore a versionsPost
        const restore = `mutation {
          restoreVersionAutosavePost(id: ${formatGraphQLID({ nextbase }, versionID)}) {
            title
          }
        }`

        await restClient.GRAPHQL_POST({
          body: JSON.stringify({ query: restore }),
        })

        const query = `query {
          AutosavePost(id: ${formatGraphQLID({ nextbase }, postID)}) {
            title
          }
        }`

        const { data } = await restClient
          .GRAPHQL_POST({
            body: JSON.stringify({ query }),
          })
          .then((res) => res.json())

        expect(data.AutosavePost.title).toStrictEqual(collectionGraphQLOriginalTitle)
      })
    })
  })

  test.describe('Collections - REST', () => {
    test('sholud query versions', async ({ nextbase, restClient }) => {
      // Create a post and update it to generate a version
      const autosavePost = await nextbase.create({
        collection: autosaveCollectionSlug,
        data: {
          description: 'test description',
          title: 'initial title',
        },
        overrideAccess: true,
      })

      await nextbase.update({
        id: autosavePost.id,
        collection: autosaveCollectionSlug,
        data: {
          title: 'updated title',
        },
        overrideAccess: true,
      })

      const response = await restClient.GET(`/${autosaveCollectionSlug}/versions`)
      expect(response.status).toBe(200)
      const json = await response.json()

      // Find the version for our post
      const ourVersion = json.docs.find((doc) => doc.parent === autosavePost.id)
      expect(ourVersion).toBeDefined()
      expect(ourVersion.parent).toBe(autosavePost.id)

      const responseByID = await restClient.GET(
        `/${autosaveCollectionSlug}/versions/${ourVersion.id}`,
      )
      expect(responseByID.status).toBe(200)
      const jsonByID = await responseByID.json()
      expect(jsonByID.parent).toBe(autosavePost.id)
    })

    test('should allow query by latest', async ({ nextbase, restClient }) => {
      async function createVersion({ title }: { title: string }) {
        return nextbase.create({
          collection: draftCollectionSlug,
          data: {
            description: 'Test Description',
            title,
          },
          overrideAccess: true,
        })
      }

      async function updateVersion({
        id,
        data,
      }: {
        data: Partial<DraftPost>
        id: number | string
      }) {
        return nextbase.update({
          id,
          collection: draftCollectionSlug,
          data,
          overrideAccess: true,
        })
      }

      const version1 = await createVersion({
        title: 'test1',
      })

      await updateVersion({
        id: version1.id,
        data: {
          title: 'test1 updated',
        },
      })

      const newestVersion = await updateVersion({
        id: version1.id,
        data: {
          title: 'test2 updated',
        },
      })

      const query = qs.stringify(
        {
          where: {
            and: [
              {
                latest: {
                  equals: true,
                },
              },
              {
                parent: {
                  equals: version1.id,
                },
              },
            ],
          },
        },
        {
          addQueryPrefix: true,
        },
      )

      const response = await restClient.GET(`/${draftCollectionSlug}/versions${query}`)
      expect(response.status).toBe(200)
      const json = await response.json()
      expect(json.docs).toHaveLength(1)

      expect(json.docs[0].version.title).toBe(newestVersion.title)
    })
  })

  test.describe.each(['collection', 'global'] as const)('Restore - %s', (entity) => {
    const isGlobal = entity === 'global'

    const cleanup = async ({ nextbase }: { nextbase: Nextbase }) => {
      if (isGlobal) {
        await cleanupGlobal({ globalSlug: localizedGlobalSlug, nextbase })
      } else {
        await cleanupDocuments({ collectionSlugs: [restoreAccessLocalizedCollectionSlug], nextbase })
      }
    }

    test.beforeEach(cleanup)
    test.afterEach(cleanup)

    const createHistory = async ({ nextbase }: { nextbase: Nextbase }) => {
      const data = { _status: 'published' as const, title: 'Historical' }
      const created = isGlobal
        ? await nextbase.updateGlobal({ slug: localizedGlobalSlug, data, overrideAccess: true })
        : await nextbase.create({
            collection: restoreAccessLocalizedCollectionSlug,
            data,
            overrideAccess: true,
          })

      const versions = isGlobal
        ? await nextbase.findGlobalVersions({
            slug: localizedGlobalSlug,
            limit: 1,
            overrideAccess: true,
            sort: '-updatedAt',
          })
        : await nextbase.findVersions({
            collection: restoreAccessLocalizedCollectionSlug,
            limit: 1,
            overrideAccess: true,
            sort: '-updatedAt',
            where: { parent: { equals: created.id } },
          })

      await wait(10)

      const currentData = { _status: 'published' as const, title: 'Current' }

      if (isGlobal) {
        await nextbase.updateGlobal({
          slug: localizedGlobalSlug,
          data: currentData,
          overrideAccess: true,
        })
      } else {
        await nextbase.update({
          id: created.id,
          collection: restoreAccessLocalizedCollectionSlug,
          data: currentData,
          overrideAccess: true,
        })
      }

      return { id: created.id, versionID: versions.docs[0]!.id }
    }

    test('should normalize localized statuses when restoring a draft', async ({
      nextbase,
      restClient,
    }) => {
      const { id, versionID } = await createHistory({ nextbase })
      const findLive = () =>
        isGlobal
          ? nextbase.db.findGlobal({ slug: localizedGlobalSlug })
          : nextbase.db.findOne({
              collection: restoreAccessLocalizedCollectionSlug,
              where: { id: { equals: id } },
            })
      const liveBefore = await findLive()

      await restClient.login({ slug: 'users', credentials: devUser })

      const basePath = isGlobal
        ? `/globals/${localizedGlobalSlug}`
        : `/${restoreAccessLocalizedCollectionSlug}`
      const query = qs.stringify({ draft: true }, { addQueryPrefix: true })
      const response = await restClient.POST(`${basePath}/versions/${versionID}${query}`)

      expect(response.status).toBe(200)

      const restored = isGlobal
        ? await nextbase.findGlobal({
            slug: localizedGlobalSlug,
            draft: true,
            locale: 'all',
            overrideAccess: true,
          })
        : await nextbase.findByID({
            id,
            collection: restoreAccessLocalizedCollectionSlug,
            draft: true,
            locale: 'all',
            overrideAccess: true,
          })

      expect(restored._status).toEqual({ de: 'draft', en: 'draft', es: 'draft' })
      expect(await findLive()).toEqual(liveBefore)
    })

    test('should enforce the version limit when restoring a version', async ({ nextbase }) => {
      const config = isGlobal
        ? nextbase.globals.config.find(({ slug }) => slug === localizedGlobalSlug)!
        : nextbase.collections[restoreAccessLocalizedCollectionSlug].config
      const previousVersions = config.versions!

      config.versions = { ...previousVersions, [isGlobal ? 'max' : 'maxPerDoc']: 2 }

      try {
        const { id, versionID } = await createHistory({ nextbase })

        await wait(10)

        if (isGlobal) {
          await nextbase.restoreGlobalVersion({
            id: versionID,
            slug: localizedGlobalSlug,
            overrideAccess: true,
          })
        } else {
          await nextbase.restoreVersion({
            id: versionID,
            collection: restoreAccessLocalizedCollectionSlug,
            overrideAccess: true,
          })
        }

        const versions = isGlobal
          ? await nextbase.findGlobalVersions({
              slug: localizedGlobalSlug,
              pagination: false,
              overrideAccess: true,
              sort: '-updatedAt',
            })
          : await nextbase.findVersions({
              collection: restoreAccessLocalizedCollectionSlug,
              pagination: false,
              overrideAccess: true,
              sort: '-updatedAt',
              where: { parent: { equals: id } },
            })

        expect(versions.totalDocs).toBe(2)
        expect(versions.docs.map(({ version }) => version.title)).toEqual(['Historical', 'Current'])
        expect(versions.docs.map(({ id }) => id)).not.toContain(versionID)
      } finally {
        config.versions = previousVersions
      }
    })
  })

  test.describe('Globals - Local', () => {
    test('passes the effective draft mode to global field hooks and restores', async ({
      nextbase,
    }) => {
      const stages = [
        'global.beforeValidate',
        'global.beforeChange',
        'global.afterChange',
        'global.field.beforeValidate',
        'global.field.beforeChange',
        'global.field.afterChange',
      ]
      await cleanupGlobal({ deleteRecord: true, globalSlug: simpleDraftGlobalSlug, nextbase })

      try {
        await nextbase.updateGlobal({
          slug: simpleDraftGlobalSlug,
          data: { _status: 'published', title: 'historical hook value' },
          overrideAccess: true,
        })
        const { docs } = await nextbase.findGlobalVersions({
          slug: simpleDraftGlobalSlug,
          limit: 1,
          overrideAccess: true,
          sort: '-updatedAt',
        })
        const versionID = docs[0]!.id

        const draftCalls: DraftHookCall[] = []
        await nextbase.updateGlobal({
          slug: simpleDraftGlobalSlug,
          context: { draftHookCalls: draftCalls },
          data: { title: 'draft hook value' },
          draft: true,
          overrideAccess: true,
        })
        expectDraftHookCalls({ calls: draftCalls, draft: true, stages })
        expect(
          (await nextbase.findGlobal({ slug: simpleDraftGlobalSlug, overrideAccess: true })).title,
        ).toBe('historical hook value')

        const mainCalls: DraftHookCall[] = []
        await nextbase.updateGlobal({
          slug: simpleDraftGlobalSlug,
          context: { draftHookCalls: mainCalls },
          data: { _status: 'draft', title: 'main hook value' },
          draft: false,
          overrideAccess: true,
        })
        expectDraftHookCalls({ calls: mainCalls, draft: false, stages })
        expect(
          (await nextbase.findGlobal({ slug: simpleDraftGlobalSlug, overrideAccess: true })).title,
        ).toBe('main hook value')

        const draftRestoreCalls: DraftHookCall[] = []
        await restoreVersionOperationGlobal({
          id: versionID,
          draft: true,
          globalConfig: nextbase.globals.config.find(({ slug }) => slug === simpleDraftGlobalSlug)!,
          overrideAccess: true,
          req: await createNextbaseRequest({
            context: { draftHookCalls: draftRestoreCalls },
            nextbase,
          }),
        })
        expectDraftHookCalls({
          calls: draftRestoreCalls,
          draft: true,
          stages: ['global.afterChange', 'global.field.afterChange'],
        })
        expect(
          (await nextbase.findGlobal({ slug: simpleDraftGlobalSlug, overrideAccess: true })).title,
        ).toBe('main hook value')

        const mainRestoreCalls: DraftHookCall[] = []
        await nextbase.restoreGlobalVersion({
          id: versionID,
          slug: simpleDraftGlobalSlug,
          context: { draftHookCalls: mainRestoreCalls },
          overrideAccess: true,
        })
        expectDraftHookCalls({
          calls: mainRestoreCalls,
          draft: false,
          stages: ['global.afterChange', 'global.field.afterChange'],
        })
        expect(
          (await nextbase.findGlobal({ slug: simpleDraftGlobalSlug, overrideAccess: true })).title,
        ).toBe('historical hook value')

        const validationCalls: DraftHookCall[] = []
        const token = `global draft hook validation ${Date.now()}`
        const unregister = registerValidationDraftHookCalls({ calls: validationCalls, token })
        try {
          const validation = await nextbase.validateGlobal({
            slug: simpleDraftGlobalSlug,
            context: { draftHookToken: token },
            data: { title: 'validated hook value' },
            draft: true,
            overrideAccess: true,
          })
          expect(validation.valid).toBe(true)
        } finally {
          unregister()
        }
        expectDraftHookCalls({
          calls: validationCalls,
          draft: undefined,
          stages: stages.filter((stage) => !stage.endsWith('afterChange')),
        })
      } finally {
        await cleanupGlobal({ deleteRecord: true, globalSlug: simpleDraftGlobalSlug, nextbase })
      }
      const liveGlobalAfterCleanup = await nextbase.db.findGlobal({ slug: simpleDraftGlobalSlug })
      expect(Object.keys(liveGlobalAfterCleanup ?? {})).toHaveLength(0)
    })

    let globalVersionID: number | string
    test.beforeEach(async ({ nextbase }) => {
      const title2 = 'Here is an updated global title in EN'
      await nextbase.updateGlobal({
        slug: autoSaveGlobalSlug,
        data: {
          title: 'Test Global',
        },
        overrideAccess: true,
      })

      await nextbase.updateGlobal({
        slug: autoSaveGlobalSlug,
        data: {
          title: title2,
        },
        overrideAccess: true,
      })

      const versions = await nextbase.findGlobalVersions({
        slug: autoSaveGlobalSlug,
        overrideAccess: true,
      })

      globalVersionID = versions.docs[0]!.id
    })
    test.describe('Create', () => {
      test('should allow a new version to be created', async ({ nextbase }) => {
        const title2 = 'Here is an updated global title in EN'
        const updatedGlobal = await nextbase.findGlobal({
          slug: autoSaveGlobalSlug,
          overrideAccess: true,
        })
        expect(updatedGlobal.title).toBe(title2)
        expect(updatedGlobal._status).toStrictEqual('draft')
        expect(globalVersionID).toBeDefined()
      })

      test('ensure global can be published after saving draft', async ({ nextbase }) => {
        const draftVersion = await nextbase.updateGlobal({
          slug: 'max-versions',
          data: {
            _status: 'draft',
            title: 'Draft',
          },
          draft: true,
          overrideAccess: true,
        })
        expect(draftVersion.title).toStrictEqual('Draft')
        expect(draftVersion._status).toStrictEqual('draft')

        const publishedVersion = await nextbase.updateGlobal({
          slug: 'max-versions',
          data: {
            _status: 'published',
            title: 'Published',
          },
          draft: false,
          overrideAccess: true,
        })
        expect(publishedVersion.title).toStrictEqual('Published')
        expect(publishedVersion._status).toStrictEqual('published')
      })

      test('should have different createdAt in a new global version while the same version.createdAt', async ({
        nextbase,
      }) => {
        await seedGlobalSiblingLocales({
          slug: autoSaveGlobalSlug,
          nextbase,
          title: 'Initial global title',
        })

        const doc = await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: { title: 'asd' },
          overrideAccess: true,
          publishAllLocales: true,
        })

        await wait(10)

        const upd = await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: { title: 'asd2' },
          overrideAccess: true,
          publishAllLocales: true,
        })

        expect(upd.createdAt).toBe(doc.createdAt)

        const {
          docs: [latestVersionData],
        } = await nextbase.findGlobalVersions({
          slug: autoSaveGlobalSlug,
          overrideAccess: true,
          where: {
            latest: {
              equals: true,
            },
          },
        })

        // Version itself should have new createdAt
        expect(new Date(latestVersionData.createdAt) > new Date(doc.createdAt)).toBe(true)
        // But the same version.createdAt!
        expect(latestVersionData.version.createdAt).toBe(doc.createdAt)

        const fromNonVersionsTable = await nextbase.findGlobal({
          slug: autoSaveGlobalSlug,
          draft: false,
          overrideAccess: true,
        })

        // createdAt from non-versions should be the same as version_createdAt in versions
        expect(fromNonVersionsTable.createdAt).toBe(latestVersionData.version.createdAt)
        // When creating a new version - updatedAt should match
        expect(fromNonVersionsTable.updatedAt).toBe(latestVersionData.version.updatedAt)
      })
    })

    test('should properly clean up old versions when reached versions.max', async ({ nextbase }) => {
      const getLatestVersion = () =>
        nextbase
          .findGlobalVersions({
            slug: 'max-versions',
            limit: 1,
            overrideAccess: true,
            sort: '-createdAt',
          })
          .then((r) => r.docs[0])

      await nextbase.updateGlobal({
        slug: 'max-versions',
        data: { title: '1' },
        overrideAccess: true,
      })
      const version_1 = await getLatestVersion()
      await nextbase.updateGlobal({
        slug: 'max-versions',
        data: { title: '2' },
        overrideAccess: true,
      })
      await nextbase.updateGlobal({
        slug: 'max-versions',
        data: { title: '3' },
        overrideAccess: true,
      })
      const version_1_deleted = await nextbase.findGlobalVersionByID({
        id: version_1?.id as string,
        slug: 'max-versions',
        disableErrors: true,
        overrideAccess: true,
      })
      expect(version_1_deleted).toBeFalsy()
    })

    test('findGlobalVersions - pagination should work correctly', async ({ nextbase }) => {
      for (let i = 0; i < 100; i++) {
        await nextbase.updateGlobal({
          slug: 'draft-unlimited-global',
          data: { title: 'title' },
          overrideAccess: true,
        })
      }
      const res = await nextbase.findGlobalVersions({
        slug: 'draft-unlimited-global',
        overrideAccess: true,
      })
      expect(res.totalDocs).toBe(100)
      expect(res.docs).toHaveLength(10)
      const resPaginationFalse = await nextbase.findGlobalVersions({
        slug: 'draft-unlimited-global',
        overrideAccess: true,
        pagination: false,
      })
      expect(resPaginationFalse.docs).toHaveLength(100)
      expect(resPaginationFalse.totalDocs).toBe(100)

      const resPaginationFalseLimit0 = await nextbase.findGlobalVersions({
        slug: 'draft-unlimited-global',
        limit: 0,
        overrideAccess: true,
        pagination: false,
      })
      expect(resPaginationFalseLimit0.docs).toHaveLength(100)
      expect(resPaginationFalseLimit0.totalDocs).toBe(100)
    })

    test.describe('Read', () => {
      test('should reject invalid IDs before finding a global version', async ({ nextbase }) => {
        const invalidIDs: unknown[] = [
          undefined,
          null,
          '',
          Number.NaN,
          Number.POSITIVE_INFINITY,
          {},
        ]

        for (const invalidID of invalidIDs) {
          await expect(
            nextbase.findGlobalVersionByID({
              id: invalidID as string,
              slug: autoSaveGlobalSlug,
            }),
          ).rejects.toBeInstanceOf(NotFound)
        }
      })

      test('should allow a global version to be retrieved by ID', async ({ nextbase }) => {
        const version = await nextbase.findGlobalVersionByID({
          id: globalVersionID,
          slug: autoSaveGlobalSlug,
          overrideAccess: true,
        })

        expect(version.id).toStrictEqual(globalVersionID)
      })

      test('should findGlobalVersions with limit: 0', async ({ nextbase }) => {
        await nextbase.db.deleteVersions({ globalSlug: draftUnlimitedGlobalSlug, where: {} })
        for (let i = 0; i < 100; i++) {
          await nextbase.updateGlobal({
            slug: draftUnlimitedGlobalSlug,
            data: { title: 'global' },
            overrideAccess: true,
          })
        }

        const res = await nextbase.findGlobalVersions({
          slug: draftUnlimitedGlobalSlug,
          limit: 0,
          overrideAccess: true,
        })

        expect(res.docs).toHaveLength(100)
      })
    })

    test.describe('Update', () => {
      test('should allow a global version to save locales properly', async ({ nextbase }) => {
        const englishTitle = 'Title in EN'
        const spanishTitle = 'Title in ES'

        await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: {
            title: englishTitle,
          },
          overrideAccess: true,
        })

        const updatedGlobalES = await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: {
            title: spanishTitle,
          },
          locale: 'es',
          overrideAccess: true,
        })

        expect(updatedGlobalES.title).toBe(spanishTitle)

        const newEnglishTitle = 'New title in EN'

        await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: {
            title: newEnglishTitle,
          },
          overrideAccess: true,
        })

        const versions = await nextbase.findGlobalVersions({
          slug: autoSaveGlobalSlug,
          locale: 'all',
          overrideAccess: true,
        })

        expect(versions.docs[0].version.title.en).toStrictEqual(newEnglishTitle)
        expect(versions.docs[0].version.title.es).toStrictEqual(spanishTitle)
      })

      test('should have correct updatedAt timestamps for globals when saving drafts', async ({
        nextbase,
      }) => {
        const created = await nextbase.updateGlobal({
          slug: draftGlobalSlug,
          data: {
            title: 'title',
          },
          draft: true,
          overrideAccess: true,
        })

        await wait(10)

        const updated = await nextbase.updateGlobal({
          slug: draftGlobalSlug,
          data: {
            title: 'updated title',
          },
          draft: true,
          overrideAccess: true,
        })

        const createdUpdatedAt = new Date(created.updatedAt)
        const updatedUpdatedAt = new Date(updated.updatedAt)

        expect(Number(updatedUpdatedAt)).toBeGreaterThan(Number(createdUpdatedAt))
      })

      test('should have correct updatedAt timestamps for globals when saving drafts with autosave', async ({
        nextbase,
      }) => {
        const created = await nextbase.updateGlobal({
          slug: draftGlobalSlug,
          data: {
            title: 'title',
          },
          draft: true,
          overrideAccess: true,
        })

        await wait(10)

        const updated = await nextbase.updateGlobal({
          slug: draftGlobalSlug,
          autosave: true,
          data: {
            title: 'updated title',
          },
          draft: true,
          overrideAccess: true,
        })

        const createdUpdatedAt = new Date(created.updatedAt)
        const updatedUpdatedAt = new Date(updated.updatedAt)

        expect(Number(updatedUpdatedAt)).toBeGreaterThan(Number(createdUpdatedAt))
      })
    })

    test.describe('Restore', () => {
      test.afterEach(async ({ nextbase }) => {
        await nextbase.db.deleteVersions({ globalSlug: simpleDraftGlobalSlug, where: {} })
      })

      test('should allow a global version to be restored', async ({ nextbase }) => {
        const title2 = 'Another updated title in EN'

        await seedGlobalSiblingLocales({
          slug: autoSaveGlobalSlug,
          nextbase,
          title: 'Restorable global title',
        })

        const updatedGlobal = await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: {
            title: title2,
          },
          overrideAccess: true,
          publishAllLocales: true,
        })

        expect(updatedGlobal.title).toBe(title2)

        // Make sure it was updated correctly
        const foundUpdatedGlobal = await nextbase.findGlobal({
          slug: autoSaveGlobalSlug,
          draft: true,
          overrideAccess: true,
        })
        expect(foundUpdatedGlobal.title).toBe(title2)

        const versions = await nextbase.findGlobalVersions({
          slug: autoSaveGlobalSlug,
          overrideAccess: true,
        })

        const restore = await nextbase.restoreGlobalVersion({
          id: versions.docs[1]!.id,
          slug: autoSaveGlobalSlug,
          overrideAccess: true,
        })

        expect(restore.title).toBe(versions.docs[1]!.version.title)
        expect(restore.globalType).toBe(autoSaveGlobalSlug)

        const restoredGlobal = await nextbase.findGlobal({
          slug: autoSaveGlobalSlug,
          draft: true,
          overrideAccess: true,
        })

        expect(restoredGlobal.title).toBe(restore.title)
      })
      test('should restore a never-published global as a draft without creating a live global', async ({
        nextbase,
        restClient,
      }) => {
        await nextbase.updateGlobal({
          slug: simpleDraftGlobalSlug,
          data: { title: 'Historical' },
          draft: true,
          overrideAccess: true,
        })

        const { docs } = await nextbase.findGlobalVersions({
          slug: simpleDraftGlobalSlug,
          limit: 1,
          overrideAccess: true,
          sort: '-updatedAt',
        })

        await nextbase.updateGlobal({
          slug: simpleDraftGlobalSlug,
          data: { title: 'Current' },
          draft: true,
          overrideAccess: true,
        })

        const liveGlobalBeforeRestore = await nextbase.db.findGlobal({ slug: simpleDraftGlobalSlug })

        expect(Object.keys(liveGlobalBeforeRestore ?? {})).toHaveLength(0)

        await restClient.login({ slug: 'users', credentials: devUser })

        const response = await restClient.POST(
          `/globals/${simpleDraftGlobalSlug}/versions/${docs[0]!.id}?draft=true`,
        )

        expect(response.status).toBe(200)

        const restoredDraft = await nextbase.findGlobal({
          slug: simpleDraftGlobalSlug,
          draft: true,
          overrideAccess: true,
        })

        expect(restoredDraft.title).toBe('Historical')
        expect(restoredDraft._status).toBe('draft')

        const liveGlobalAfterRestore = await nextbase.db.findGlobal({ slug: simpleDraftGlobalSlug })

        expect(Object.keys(liveGlobalAfterRestore ?? {})).toHaveLength(0)
      })
    })

    test.describe('Global update access control', () => {
      const seedGlobalForUpdateAccess = async (nextbase: Nextbase) => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'historical' },
          overrideAccess: true,
        })

        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'current' },
          overrideAccess: true,
        })
      }

      test.afterEach(async ({ nextbase }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'reset' },
          overrideAccess: true,
        })

        await nextbase.db.deleteVersions({
          globalSlug: restoreAccessGlobalSlug,
          where: {},
        })

        await nextbase.updateGlobal({
          slug: restoreAccessNoVersionsGlobalSlug,
          data: { title: 'reset' },
          overrideAccess: true,
        })
      })

      test('should allow updates when the current global matches the access constraint', async ({
        nextbase,
      }) => {
        await seedGlobalForUpdateAccess(nextbase)

        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'unlocked' },
          overrideAccess: true,
        })

        const updated = await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'updated' },
          overrideAccess: false,
          user,
        })

        expect(updated.title).toBe('updated')
      })

      test('should reject updates when the current global does not match the access constraint', async ({
        nextbase,
      }) => {
        await seedGlobalForUpdateAccess(nextbase)

        await expect(
          nextbase.updateGlobal({
            slug: restoreAccessGlobalSlug,
            data: { title: 'updated' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const current = await nextbase.findGlobal({
          slug: restoreAccessGlobalSlug,
          overrideAccess: true,
        })
        expect(current.title).toBe('current')
      })

      test('should reject updates when the latest draft does not match access but the main document does', async ({
        nextbase,
      }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'published', title: 'unlocked' },
          overrideAccess: true,
        })
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'locked draft' },
          draft: true,
          overrideAccess: true,
        })

        await expect(
          nextbase.updateGlobal({
            slug: restoreAccessGlobalSlug,
            data: { title: 'updated' },
            draft: true,
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const current = await nextbase.findGlobal({
          slug: restoreAccessGlobalSlug,
          draft: true,
          overrideAccess: true,
        })

        expect(current.title).toBe('locked draft')
      })

      test('should publish when both the latest draft and main document match update access', async ({
        nextbase,
      }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'published', title: 'unlocked' },
          overrideAccess: true,
        })

        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'unlocked' },
          draft: true,
          overrideAccess: true,
        })

        const published = await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'published', title: 'published with access' },
          overrideAccess: false,
          user,
        })

        expect(published.title).toBe('published with access')
        expect(published._status).toBe('published')
      })

      test('should reject publishing an accessible draft when the main document fails update access', async ({
        nextbase,
      }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'published', title: 'locked main document' },
          overrideAccess: true,
        })

        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'unlocked' },
          draft: true,
          overrideAccess: true,
        })

        // Editing the accessible draft is allowed even though the main document is locked.
        const draft = await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'unlocked' },
          draft: true,
          overrideAccess: false,
          user,
        })

        expect(draft.title).toBe('unlocked')

        const versionsBefore = await nextbase.findGlobalVersions({
          slug: restoreAccessGlobalSlug,
          overrideAccess: true,
        })

        await expect(
          nextbase.updateGlobal({
            slug: restoreAccessGlobalSlug,
            data: { _status: 'published', title: 'published by restricted user' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const mainDocument = await nextbase.findGlobal({
          slug: restoreAccessGlobalSlug,
          overrideAccess: true,
        })
        const latestDraft = await nextbase.findGlobal({
          slug: restoreAccessGlobalSlug,
          draft: true,
          overrideAccess: true,
        })
        const versionsAfter = await nextbase.findGlobalVersions({
          slug: restoreAccessGlobalSlug,
          overrideAccess: true,
        })

        expect(mainDocument.title).toBe('locked main document')
        expect(mainDocument._status).toBe('published')
        expect(latestDraft.title).toBe('unlocked')
        expect(latestDraft._status).toBe('draft')
        expect(versionsAfter.totalDocs).toBe(versionsBefore.totalDocs)
      })

      test('should reject an id-based access constraint without treating the id as a parent', async ({
        nextbase,
      }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'published', title: 'id access main document' },
          overrideAccess: true,
        })

        const mainDocument = await nextbase.db.findGlobal({ slug: restoreAccessGlobalSlug })

        expect(mainDocument.id).toBeDefined()

        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'unlocked' },
          draft: true,
          overrideAccess: true,
        })

        const { docs: versions } = await nextbase.findGlobalVersions({
          slug: restoreAccessGlobalSlug,
          limit: 1,
          overrideAccess: true,
          where: { latest: { equals: true } },
        })

        // Global drafts have no stable document ID. Neither the main document's ID
        // nor the version row's ID may grant access to the draft.
        const nonmatchingID =
          typeof mainDocument.id === 'number' ? mainDocument.id + 1 : '000000000000000000000000'

        for (const id of [mainDocument.id, versions[0]!.id, nonmatchingID]) {
          await expect(
            nextbase.updateGlobal({
              slug: restoreAccessGlobalSlug,
              context: {
                restoreAccessGlobalID: id,
                restoreAccessMode: 'idConstraint',
              },
              data: { title: 'id access updated' },
              draft: true,
              overrideAccess: false,
              user,
            }),
          ).rejects.toThrow(Forbidden)
        }
      })

      test('should allow a matching id constraint on a non-versioned global', async ({
        nextbase,
      }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessNoVersionsGlobalSlug,
          data: { title: 'locked' },
          overrideAccess: true,
        })

        const mainDocument = await nextbase.db.findGlobal({
          slug: restoreAccessNoVersionsGlobalSlug,
        })

        expect(mainDocument.id).toBeDefined()

        const updated = await nextbase.updateGlobal({
          slug: restoreAccessNoVersionsGlobalSlug,
          context: {
            restoreAccessGlobalID: mainDocument.id,
            restoreAccessMode: 'idConstraint',
          },
          data: { title: 'updated by id' },
          overrideAccess: false,
          user,
        })

        expect(updated.title).toBe('updated by id')
      })

      test('should reject non-versioned global updates outside the access constraint', async ({
        nextbase,
      }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessNoVersionsGlobalSlug,
          data: { title: 'current' },
          overrideAccess: true,
        })

        await expect(
          nextbase.updateGlobal({
            slug: restoreAccessNoVersionsGlobalSlug,
            data: { title: 'updated' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const current = await nextbase.findGlobal({
          slug: restoreAccessNoVersionsGlobalSlug,
          overrideAccess: true,
        })
        expect(current.title).toBe('current')
      })

      test('should use one global lookup when access is not constrained', async ({ nextbase }) => {
        const findGlobal = vi.spyOn(nextbase.db, 'findGlobal')

        try {
          await nextbase.updateGlobal({
            slug: restoreAccessNoVersionsGlobalSlug,
            data: { title: 'updated' },
            overrideAccess: true,
          })

          expect(findGlobal).toHaveBeenCalledTimes(1)
        } finally {
          findGlobal.mockRestore()
        }
      })
    })

    test.describe('Restore - access control', () => {
      const seedRestoreAccessGlobal = async (nextbase: Nextbase): Promise<number | string> => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'historical' },
          overrideAccess: true,
        })

        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'current' },
          overrideAccess: true,
        })

        const versions = await nextbase.findGlobalVersions({
          slug: restoreAccessGlobalSlug,
          limit: 100,
          overrideAccess: true,
        })

        const target = versions.docs.find((doc) => doc.version.title === 'historical')

        return target!.id
      }

      test.afterEach(async ({ nextbase }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'reset' },
          overrideAccess: true,
        })

        await nextbase.db.deleteVersions({
          globalSlug: restoreAccessGlobalSlug,
          where: {},
        })
      })

      test('should restore when update access returns true', async ({ nextbase }) => {
        const versionID = await seedRestoreAccessGlobal(nextbase)

        const restored = await nextbase.restoreGlobalVersion({
          id: versionID,
          slug: restoreAccessGlobalSlug,
          context: { restoreAccessMode: 'allow' },
          overrideAccess: false,
          user,
        })

        expect(restored.title).toBe('historical')
      })

      test('should throw Forbidden when update access returns false', async ({ nextbase }) => {
        const versionID = await seedRestoreAccessGlobal(nextbase)

        await expect(
          nextbase.restoreGlobalVersion({
            id: versionID,
            slug: restoreAccessGlobalSlug,
            context: { restoreAccessMode: 'deny' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const current = await nextbase.findGlobal({
          slug: restoreAccessGlobalSlug,
          overrideAccess: true,
        })
        expect(current.title).toBe('current')
      })

      test('should restore when the current global matches the update Where constraint', async ({
        nextbase,
      }) => {
        const versionID = await seedRestoreAccessGlobal(nextbase)

        // Move the current global into the 'unlocked' state so it satisfies the
        // constrained update rule (title equals 'unlocked').
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'unlocked' },
          overrideAccess: true,
        })

        const restored = await nextbase.restoreGlobalVersion({
          id: versionID,
          slug: restoreAccessGlobalSlug,
          overrideAccess: false,
          user,
        })

        expect(restored.title).toBe('historical')
      })

      test('should throw Forbidden when the current global does not match the update Where constraint', async ({
        nextbase,
      }) => {
        // Current title is 'current', constraint requires title === 'unlocked',
        // so the current global does not match and restore must be denied.
        const versionID = await seedRestoreAccessGlobal(nextbase)

        await expect(
          nextbase.restoreGlobalVersion({
            id: versionID,
            slug: restoreAccessGlobalSlug,
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const current = await nextbase.findGlobal({
          slug: restoreAccessGlobalSlug,
          overrideAccess: true,
        })
        expect(current.title).toBe('current')
      })

      test('should throw Forbidden when read-version access filters out the selected version', async ({
        nextbase,
      }) => {
        const versionID = await seedRestoreAccessGlobal(nextbase)

        await expect(
          nextbase.restoreGlobalVersion({
            id: versionID,
            slug: restoreAccessGlobalSlug,
            // Allow the update so the read-version check is isolated.
            context: { readVersionsMode: 'constrained', restoreAccessMode: 'allow' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const current = await nextbase.findGlobal({
          slug: restoreAccessGlobalSlug,
          overrideAccess: true,
        })
        expect(current.title).toBe('current')
      })
    })

    test.describe('Restore - publication access control', () => {
      const createdCollectionDocIDs: Array<number | string> = []
      const createdLocalizedDocIDs: Array<number | string> = []

      test.afterEach(async ({ nextbase }) => {
        for (const id of createdCollectionDocIDs) {
          await nextbase.delete({
            id,
            collection: restoreAccessCollectionSlug,
            overrideAccess: true,
          })
        }
        createdCollectionDocIDs.length = 0

        for (const id of createdLocalizedDocIDs) {
          await nextbase.delete({
            id,
            collection: restoreAccessLocalizedCollectionSlug,
            overrideAccess: true,
          })
        }
        createdLocalizedDocIDs.length = 0

        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { title: 'reset' },
          overrideAccess: true,
        })
        await nextbase.db.deleteVersions({
          globalSlug: restoreAccessGlobalSlug,
          where: {},
        })
      })

      const findCollectionVersionByStatus = async (
        nextbase: Nextbase,
        docID: number | string,
        status: string,
      ): Promise<number | string> => {
        const versions = await nextbase.findVersions({
          collection: restoreAccessCollectionSlug,
          limit: 100,
          overrideAccess: true,
          where: { parent: { equals: docID } },
        })
        const target = versions.docs.find((doc) => doc.version._status === status)

        return target!.id
      }

      test('should deny restoring a published version when update access denies publishing', async ({
        nextbase,
      }) => {
        const doc = await nextbase.create({
          collection: restoreAccessCollectionSlug,
          data: { _status: 'published', title: 'published' },
          overrideAccess: true,
        })
        createdCollectionDocIDs.push(doc.id)

        // Unpublish so the live document is a draft and a historical published version exists.
        await nextbase.update({
          id: doc.id,
          collection: restoreAccessCollectionSlug,
          data: { _status: 'draft', title: 'unpublished' },
          overrideAccess: true,
        })

        const publishedVersionID = await findCollectionVersionByStatus(nextbase, doc.id, 'published')

        // Restoring the published version would re-publish; the publish gate must deny it now
        // that access.update sees the effective _status the restore will write.
        await expect(
          nextbase.restoreVersion({
            id: publishedVersionID,
            collection: restoreAccessCollectionSlug,
            context: { restoreAccessMode: 'publishGate' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const current = await nextbase.findByID({
          id: doc.id,
          collection: restoreAccessCollectionSlug,
          draft: true,
          overrideAccess: true,
        })
        expect(current._status).toBe('draft')
      })

      test('should allow restoring a draft version under the publish gate', async ({ nextbase }) => {
        const doc = await nextbase.create({
          collection: restoreAccessCollectionSlug,
          data: { _status: 'published', title: 'published' },
          overrideAccess: true,
        })
        createdCollectionDocIDs.push(doc.id)

        await nextbase.update({
          id: doc.id,
          collection: restoreAccessCollectionSlug,
          data: { _status: 'draft', title: 'draft version' },
          draft: true,
          overrideAccess: true,
        })

        const draftVersionID = await findCollectionVersionByStatus(nextbase, doc.id, 'draft')

        // The restore writes _status='draft', which the publish gate permits - confirming the fix
        // passes the real _status rather than blanket-denying restores.
        const restored = await nextbase.restoreVersion({
          id: draftVersionID,
          collection: restoreAccessCollectionSlug,
          context: { restoreAccessMode: 'publishGate' },
          overrideAccess: false,
          user,
        })

        expect(restored._status).toBe('draft')
      })

      test('should deny restoring a draft version when update access denies unpublishing', async ({
        nextbase,
      }) => {
        const doc = await nextbase.create({
          collection: restoreAccessCollectionSlug,
          data: { _status: 'published', title: 'published' },
          overrideAccess: true,
        })
        createdCollectionDocIDs.push(doc.id)

        // Create a draft version while the live document stays published.
        await nextbase.update({
          id: doc.id,
          collection: restoreAccessCollectionSlug,
          data: { _status: 'draft', title: 'draft version' },
          draft: true,
          overrideAccess: true,
        })

        const draftVersionID = await findCollectionVersionByStatus(nextbase, doc.id, 'draft')

        // Restoring the draft version would unpublish the live document; the unpublish gate must
        // deny it.
        await expect(
          nextbase.restoreVersion({
            id: draftVersionID,
            collection: restoreAccessCollectionSlug,
            context: { restoreAccessMode: 'unpublishGate' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)
      })

      const seedCollectionRestoreReadAccess = async ({
        nextbase,
      }: {
        nextbase: Nextbase
      }): Promise<{ docID: number | string; versionID: number | string }> => {
        const doc = await nextbase.create({
          collection: restoreAccessCollectionSlug,
          data: { title: 'historical' },
          overrideAccess: true,
        })
        createdCollectionDocIDs.push(doc.id)

        await nextbase.update({
          id: doc.id,
          collection: restoreAccessCollectionSlug,
          data: { title: 'current' },
          overrideAccess: true,
        })

        const versions = await nextbase.findVersions({
          collection: restoreAccessCollectionSlug,
          limit: 100,
          overrideAccess: true,
          where: { parent: { equals: doc.id } },
        })
        const target = versions.docs.find((version) => version.version.title === 'historical')

        return { docID: doc.id, versionID: target!.id }
      }

      test('should throw Forbidden when restoring a collection version without read-version access', async ({
        nextbase,
      }) => {
        const { docID, versionID } = await seedCollectionRestoreReadAccess({ nextbase })

        await expect(
          nextbase.restoreVersion({
            id: versionID,
            collection: restoreAccessCollectionSlug,
            // Allow the update so the read-version check is isolated.
            context: { readVersionsMode: 'deny', restoreAccessMode: 'allow' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const current = await nextbase.findByID({
          id: docID,
          collection: restoreAccessCollectionSlug,
          draft: true,
          overrideAccess: true,
        })
        expect(current.title).toBe('current')
      })

      test('should throw Forbidden when collection read-version access filters out the selected version', async ({
        nextbase,
      }) => {
        const { docID, versionID } = await seedCollectionRestoreReadAccess({ nextbase })

        await expect(
          nextbase.restoreVersion({
            id: versionID,
            collection: restoreAccessCollectionSlug,
            // Allow the update so the read-version check is isolated.
            context: { readVersionsMode: 'constrained', restoreAccessMode: 'allow' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const current = await nextbase.findByID({
          id: docID,
          collection: restoreAccessCollectionSlug,
          draft: true,
          overrideAccess: true,
        })
        expect(current.title).toBe('current')
      })

      test('should restore a collection version when read-version and update access allow it', async ({
        nextbase,
      }) => {
        const { versionID } = await seedCollectionRestoreReadAccess({ nextbase })

        const restored = await nextbase.restoreVersion({
          id: versionID,
          collection: restoreAccessCollectionSlug,
          context: { restoreAccessMode: 'allow' },
          overrideAccess: false,
          user,
        })

        expect(restored.title).toBe('historical')
      })

      test('should authorize the draft intent when restoring a published global as a draft', async ({
        nextbase,
        restClient,
      }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'published', title: 'Historical' },
          overrideAccess: true,
        })

        const { docs } = await nextbase.findGlobalVersions({
          slug: restoreAccessGlobalSlug,
          limit: 1,
          overrideAccess: true,
          sort: '-updatedAt',
        })

        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'published', title: 'Current' },
          overrideAccess: true,
        })

        const publishedBefore = await nextbase.db.findGlobal({ slug: restoreAccessGlobalSlug })
        const { user } = await restClient.login({ slug: 'users', credentials: devUser })
        const req = await createNextbaseRequest({
          context: { restoreAccessMode: 'publishGate' },
          nextbase,
          user: { ...user, collection: 'users' },
        })

        await restoreVersionOperationGlobal({
          id: docs[0]!.id,
          draft: true,
          globalConfig: nextbase.globals.config.find(
            ({ slug }) => slug === restoreAccessGlobalSlug,
          )!,
          overrideAccess: false,
          req,
        })

        const restoredDraft = await nextbase.findGlobal({
          slug: restoreAccessGlobalSlug,
          draft: true,
          overrideAccess: true,
        })

        expect(restoredDraft.title).toBe('Historical')
        expect(restoredDraft._status).toBe('draft')
        expect(await nextbase.db.findGlobal({ slug: restoreAccessGlobalSlug })).toEqual(
          publishedBefore,
        )

        req.context.restoreAccessMode = 'unpublishGate'

        await expect(
          restoreVersionOperationGlobal({
            id: docs[0]!.id,
            draft: true,
            globalConfig: nextbase.globals.config.find(
              ({ slug }) => slug === restoreAccessGlobalSlug,
            )!,
            overrideAccess: false,
            req,
          }),
        ).rejects.toThrow(Forbidden)
      })

      test('should reject a global draft restore outside the update access constraint', async ({
        nextbase,
        restClient,
      }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'published', title: 'Historical' },
          overrideAccess: true,
        })

        const { docs } = await nextbase.findGlobalVersions({
          slug: restoreAccessGlobalSlug,
          limit: 1,
          overrideAccess: true,
          sort: '-updatedAt',
        })

        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'published', title: 'Current' },
          overrideAccess: true,
        })

        const publishedBefore = await nextbase.db.findGlobal({ slug: restoreAccessGlobalSlug })

        await restClient.login({ slug: 'users', credentials: devUser })

        const response = await restClient.POST(
          `/globals/${restoreAccessGlobalSlug}/versions/${docs[0]!.id}?draft=true`,
        )

        expect(response.status).toBe(403)
        expect(await nextbase.db.findGlobal({ slug: restoreAccessGlobalSlug })).toEqual(
          publishedBefore,
        )
      })

      test('should deny restoring a published global version when update access denies publishing', async ({
        nextbase,
      }) => {
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'published', title: 'published' },
          overrideAccess: true,
        })

        // Unpublish so the live global is a draft and a historical published version exists.
        await nextbase.updateGlobal({
          slug: restoreAccessGlobalSlug,
          data: { _status: 'draft', title: 'unpublished' },
          overrideAccess: true,
        })

        const versions = await nextbase.findGlobalVersions({
          slug: restoreAccessGlobalSlug,
          limit: 100,
          overrideAccess: true,
        })
        const publishedVersionID = versions.docs.find(
          (doc) => doc.version._status === 'published',
        )!.id

        await expect(
          nextbase.restoreGlobalVersion({
            id: publishedVersionID,
            slug: restoreAccessGlobalSlug,
            context: { restoreAccessMode: 'publishGate' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)

        const current = await nextbase.findGlobal({
          slug: restoreAccessGlobalSlug,
          draft: true,
          overrideAccess: true,
        })
        expect(current._status).toBe('draft')
      })

      test('should deny restoring a mixed-locale version that unpublishes a locale under the unpublish gate', async ({
        nextbase,
      }) => {
        // A localized field auto-enables localizeStatus, so `_status` is stored per locale.
        // Publish both locales so the live document is fully online.
        const doc = await nextbase.create({
          collection: restoreAccessLocalizedCollectionSlug,
          data: { _status: 'published', title: 'en published' },
          locale: 'en',
          overrideAccess: true,
        })
        createdLocalizedDocIDs.push(doc.id)

        await nextbase.update({
          id: doc.id,
          collection: restoreAccessLocalizedCollectionSlug,
          data: { _status: 'published', title: 'de published' },
          locale: 'de',
          overrideAccess: true,
        })

        // Save a draft for `en` only. This leaves the live document fully published and creates a
        // version whose stored `_status` is the mixed object { en: 'draft', de: 'published' }.
        await nextbase.update({
          id: doc.id,
          collection: restoreAccessLocalizedCollectionSlug,
          data: { _status: 'draft', title: 'en draft' },
          draft: true,
          locale: 'en',
          overrideAccess: true,
        })

        const versions = await nextbase.findVersions({
          collection: restoreAccessLocalizedCollectionSlug,
          limit: 100,
          locale: 'all',
          overrideAccess: true,
          sort: '-updatedAt',
          where: { parent: { equals: doc.id } },
        })

        const mixedVersion = versions.docs.find((v) => {
          const status = v.version._status as null | Record<string, unknown>
          return status && typeof status === 'object' && status.en === 'draft'
        })

        expect(mixedVersion).toBeDefined()
        expect((mixedVersion!.version._status as Record<string, unknown>).en).toBe('draft')
        expect((mixedVersion!.version._status as Record<string, unknown>).de).toBe('published')

        // Restoring this version writes _status = { en: 'draft', de: 'published' } to the live
        // document, taking `en` offline. The restore evaluates access.update for every status it
        // writes, so the 'draft' transition hits the unpublish gate and the restore is denied.
        await expect(
          nextbase.restoreVersion({
            id: mixedVersion!.id,
            collection: restoreAccessLocalizedCollectionSlug,
            context: { restoreAccessMode: 'unpublishGate' },
            overrideAccess: false,
            user,
          }),
        ).rejects.toThrow(Forbidden)
      })
    })

    test.describe('Patch', () => {
      test('should allow a global draft to be patched', async ({ nextbase }) => {
        const originalTitle = 'Here is a published global'

        await seedGlobalSiblingLocales({
          slug: autoSaveGlobalSlug,
          nextbase,
          title: originalTitle,
        })

        await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: {
            _status: 'published',
            description: 'kjnjyhbbdsfseankuhsjsfghb',
            title: originalTitle,
          },
          overrideAccess: true,
          publishAllLocales: true,
        })

        const publishedGlobal = await nextbase.findGlobal({
          slug: autoSaveGlobalSlug,
          draft: true,
          overrideAccess: true,
        })

        const updatedTitle2 = 'Here is a draft global with a patched title'

        await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: {
            _status: 'draft',
            title: updatedTitle2,
          },
          draft: true,
          locale: 'en',
          overrideAccess: true,
        })

        await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: {
            _status: 'draft',
            title: updatedTitle2,
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        const updatedGlobal = await nextbase.findGlobal({
          slug: autoSaveGlobalSlug,
          draft: true,
          locale: 'all',
          overrideAccess: true,
        })

        expect(publishedGlobal.title).toBe(originalTitle)
        expect(updatedGlobal.title.en).toBe(updatedTitle2)
        expect(updatedGlobal.title.es).toBe(updatedTitle2)
      })

      test('should allow a draft to be published', async ({ nextbase }) => {
        const originalTitle = 'Here is a draft'

        await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: {
            _status: 'draft',
            title: originalTitle,
          },
          draft: true,
          overrideAccess: true,
        })

        const updatedTitle2 = 'Now try to publish'

        const result = await nextbase.updateGlobal({
          slug: autoSaveGlobalSlug,
          data: {
            _status: 'published',
            title: updatedTitle2,
          },
          overrideAccess: true,
        })

        expect(result.title).toBe(updatedTitle2)
      })
    })
  })

  test.describe('Globals - versions disabled', () => {
    test('should throw NotFound when finding versions of a global without versions', async ({
      nextbase,
    }) => {
      await expect(
        nextbase.findGlobalVersions({
          slug: versionsDisabledGlobalSlug as any,
          overrideAccess: true,
        }),
      ).rejects.toThrow(NotFound)
    })

    test('should throw NotFound when finding a version by ID of a global without versions', async ({
      nextbase,
    }) => {
      await expect(
        nextbase.findGlobalVersionByID({
          id: '1',
          slug: versionsDisabledGlobalSlug as any,
          overrideAccess: true,
        }),
      ).rejects.toThrow(NotFound)
    })

    test('should respond with 404 instead of 500 for REST versions of a global without versions', async ({
      restClient,
    }) => {
      const response = await restClient.GET(`/globals/${versionsDisabledGlobalSlug}/versions`)

      expect(response.status).toBe(404)
    })

    test('should respond with 404 instead of 500 for a REST version by ID of a global without versions', async ({
      restClient,
    }) => {
      const response = await restClient.GET(`/globals/${versionsDisabledGlobalSlug}/versions/1`)

      expect(response.status).toBe(404)
    })
  })

  test.describe('Collections - versions disabled', () => {
    test('should throw NotFound when finding versions of a collection without versions', async ({
      nextbase,
    }) => {
      await expect(
        nextbase.findVersions({
          collection: versionsDisabledCollectionSlug as any,
          overrideAccess: true,
        }),
      ).rejects.toThrow(NotFound)
    })

    test('should throw NotFound when finding a version by ID of a collection without versions', async ({
      nextbase,
    }) => {
      await expect(
        nextbase.findVersionByID({
          id: '1',
          collection: versionsDisabledCollectionSlug as any,
          overrideAccess: true,
        }),
      ).rejects.toThrow(NotFound)
    })

    test('should respond with 404 instead of 500 for REST versions of a collection without versions', async ({
      restClient,
    }) => {
      const response = await restClient.GET(`/${versionsDisabledCollectionSlug}/versions`)

      expect(response.status).toBe(404)
    })

    test('should respond with 404 instead of 500 for a REST version by ID of a collection without versions', async ({
      restClient,
    }) => {
      const response = await restClient.GET(`/${versionsDisabledCollectionSlug}/versions/1`)

      expect(response.status).toBe(404)
    })
  })

  test.describe('Globals - GraphQL', () => {
    let autosaveGlobalVersionID: number | string

    async function createAndSetVersionID({ restClient }: { restClient: RESTClient }) {
      const update = `mutation {
        updateAutosaveGlobal(draft: true, data: {
          title: "${globalGraphQLOriginalTitle}"
        }) {
          _status
          title
        }
      }`
      await restClient.GRAPHQL_POST({
        body: JSON.stringify({ query: update }),
      })

      // language=graphQL
      const query = `query {
        versionsAutosaveGlobal(where: { version__title: { equals: "${globalGraphQLOriginalTitle}" } }) {
          docs {
            id
            version {
              title
            }
          }
        }
      }`

      const { data } = await restClient
        .GRAPHQL_POST({
          body: JSON.stringify({ query }),
        })
        .then((res) => res.json())

      autosaveGlobalVersionID = data.versionsAutosaveGlobal.docs[0].id
    }

    test.beforeEach(async ({ restClient }) => {
      await createAndSetVersionID({ restClient })
    })
    test.describe('Read', () => {
      test('should allow read of global versions by version id', async ({
        nextbase,
        restClient,
      }) => {
        // language=graphql
        const query = `query {
          versionAutosaveGlobal(id: ${formatGraphQLID({ nextbase }, autosaveGlobalVersionID)}) {
            id
            version {
              title
            }
          }
        }`

        const { data } = await restClient
          .GRAPHQL_POST({
            body: JSON.stringify({ query }),
          })
          .then((res) => res.json())

        expect(data.versionAutosaveGlobal.id).toBeDefined()
        expect(data.versionAutosaveGlobal.version.title).toStrictEqual(globalGraphQLOriginalTitle)
      })

      test('should allow read of global versions by querying version content', async ({
        restClient,
      }) => {
        // language=graphQL
        const query = `query {
          versionsAutosaveGlobal(where: { version__title: {equals: "${globalGraphQLOriginalTitle}" } }) {
            docs {
              id
              version {
                title
              }
            }
          }
        }`

        const { data } = await restClient
          .GRAPHQL_POST({
            body: JSON.stringify({ query }),
          })
          .then((res) => res.json())

        const doc = data.versionsAutosaveGlobal.docs[0]

        expect(doc.id).toBeDefined()
        expect(doc.version.title).toStrictEqual(globalGraphQLOriginalTitle)
      })
    })

    test.describe('Restore', () => {
      test('should allow a global version to be restored through GraphQL', async ({
        nextbase,
        restClient,
      }) => {
        const updatedTitle = 'Wrong global title'

        // Update it
        const update = `mutation {
          updateAutosaveGlobal(draft: true, data: {
            title: "${updatedTitle}"
          }) {
            title
          }
        }`
        await restClient.GRAPHQL_POST({
          body: JSON.stringify({ query: update }),
        })
        // language=graphql
        const restore = `mutation {
          restoreVersionAutosaveGlobal(id: ${formatGraphQLID({ nextbase }, autosaveGlobalVersionID)}) {
            title
          }
        }`

        const { data: restoredData, errors } = await restClient
          .GRAPHQL_POST({
            body: JSON.stringify({ query: restore }),
          })
          .then((res) => res.json())

        expect(errors).toBeUndefined()
        expect(restoredData.restoreVersionAutosaveGlobal).toEqual({
          title: globalGraphQLOriginalTitle,
        })

        const query = `query {
          AutosaveGlobal {
            title
          }
        }`

        const { data } = await restClient
          .GRAPHQL_POST({
            body: JSON.stringify({ query }),
          })
          .then((res) => res.json())
        expect(data.AutosaveGlobal).toEqual({ title: globalGraphQLOriginalTitle })
      })
    })
  })

  test.describe('Scheduled Publish', () => {
    function advancePastScheduledTime() {
      // Only move the clock used by the job query. Database timers must run normally.
      vi.useFakeTimers({ now: Date.now() + 4000, toFake: ['Date'] })
      onTestFinished(() => vi.useRealTimers())
    }

    test('should allow collection scheduled publish', async ({ nextbase }) => {
      const draft = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          description: 'hello',
          title: 'my doc to publish in the future',
        },
        draft: true,
        overrideAccess: true,
      })

      expect(draft._status).toStrictEqual('draft')

      await seedDraftCollectionSiblingLocales({
        id: draft.id,
        nextbase,
        title: 'my doc to publish in the future',
      })

      const currentDate = new Date()

      await nextbase.jobs.queue({
        input: {
          doc: {
            relationTo: draftCollectionSlug,
            value: draft.id,
          },
        },
        overrideAccess: true,
        task: 'schedulePublish',
        waitUntil: new Date(currentDate.getTime() + 3000),
      })

      advancePastScheduledTime()

      await nextbase.jobs.run({ overrideAccess: true })

      const retrieved = await nextbase.findByID({
        id: draft.id,
        collection: draftCollectionSlug,
        draft: false,
        overrideAccess: true,
      })

      expect(retrieved._status).toStrictEqual('published')

      await cleanupDocuments({
        collectionSlugs: [draftCollectionSlug, 'nextbase-jobs'],
        nextbase,
      })
    })

    test('should restrict scheduled publish based on user', async ({ nextbase }) => {
      const draft = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          description: 'hello',
          restrictedToUpdate: true,
          title: 'my doc to publish in the future',
        },
        draft: true,
        overrideAccess: true,
      })

      expect(draft._status).toStrictEqual('draft')

      const currentDate = new Date()

      await nextbase.jobs.queue({
        input: {
          doc: {
            relationTo: draftCollectionSlug,
            value: draft.id,
          },
          locale: 'en',
          user: {
            relationTo: 'users',
            value: user.id,
          },
        },
        overrideAccess: true,
        task: 'schedulePublish',
        waitUntil: new Date(currentDate.getTime() + 3000),
      })

      advancePastScheduledTime()

      const res = await nextbase.jobs.run({ overrideAccess: true })

      expect(res.jobStatus[Object.keys(res.jobStatus)[0]].status).toBe('error-reached-max-retries')

      const retrieved = await nextbase.findByID({
        id: draft.id,
        collection: draftCollectionSlug,
        overrideAccess: true,
      })

      expect(retrieved._status).toStrictEqual('draft')

      await cleanupDocuments({
        collectionSlugs: [draftCollectionSlug, 'nextbase-jobs'],
        nextbase,
      })
    })

    test('should preserve the scheduling user collection for scheduled publish jobs', async ({
      nextbase,
    }) => {
      const draft = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          description: 'hello',
          title: 'my doc to publish from a secondary admin-capable auth collection',
        },
        draft: true,
        overrideAccess: true,
      })

      const req = await createNextbaseRequest({ nextbase, user: secondaryAdminUser })
      const currentDate = new Date()

      await schedulePublishHandler({
        type: 'publish',
        date: new Date(currentDate.getTime() + 3000),
        doc: {
          relationTo: draftCollectionSlug,
          value: draft.id,
        },
        localeToPublish: 'en',
        req,
        user: secondaryAdminUser,
      })

      const queuedJob = (
        await nextbase.find({
          collection: 'nextbase-jobs',
          overrideAccess: true,
          where: {
            'input.doc.value': {
              equals: draft.id,
            },
          },
        })
      ).docs[0]

      expect(queuedJob?.input?.user).toMatchObject({
        relationTo: secondaryAdminUserCollectionSlug,
        value: secondaryAdminUser.id,
      })

      advancePastScheduledTime()

      const runResponse = await nextbase.jobs.run({ overrideAccess: true })

      expect(runResponse.jobStatus?.[queuedJob.id]?.status).toBe('success')

      const published = await nextbase.findByID({
        id: draft.id,
        collection: draftCollectionSlug,
        draft: false,
        overrideAccess: true,
      })

      expect(published._status).toBe('published')
    })

    test('should run scheduled publish as the scheduling user, not the admin collection', async ({
      nextbase,
    }) => {
      const draft = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          description: 'hello',
          restrictedToSecondaryCollection: true,
          title: 'my doc restricted from the secondary auth collection',
        },
        draft: true,
        overrideAccess: true,
      })

      const req = await createNextbaseRequest({ nextbase, user: secondaryAdminUser })
      const currentDate = new Date()

      await expect(
        schedulePublishHandler({
          type: 'publish',
          date: new Date(currentDate.getTime() + 3000),
          doc: {
            relationTo: draftCollectionSlug,
            value: draft.id,
          },
          localeToPublish: 'en',
          req,
          user: secondaryAdminUser,
        }),
      ).rejects.toMatchObject({ status: 403 })

      // Queue directly to verify the job itself also enforces the scheduling user's access
      const queuedJob = await nextbase.jobs.queue({
        input: {
          type: 'publish',
          doc: {
            relationTo: draftCollectionSlug,
            value: String(draft.id),
          },
          locale: 'en',
          user: {
            relationTo: secondaryAdminUserCollectionSlug,
            value: secondaryAdminUser.id,
          },
        },
        overrideAccess: true,
        task: 'schedulePublish',
        waitUntil: new Date(currentDate.getTime() + 3000),
      })

      advancePastScheduledTime()

      const runResponse = await nextbase.jobs.run({ overrideAccess: true })

      expect(runResponse.jobStatus?.[queuedJob.id]?.status).toBe('error-reached-max-retries')

      const retrieved = await nextbase.findByID({
        id: draft.id,
        collection: draftCollectionSlug,
        overrideAccess: true,
      })

      expect(retrieved._status).toBe('draft')
    })

    test('should fail scheduled publish jobs that omit the user auth collection', async ({
      nextbase,
    }) => {
      const draft = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          description: 'hello',
          title: 'my doc scheduled with a legacy bare user id',
        },
        draft: true,
        overrideAccess: true,
      })

      const currentDate = new Date()

      await nextbase.jobs.queue({
        input: {
          doc: {
            relationTo: draftCollectionSlug,
            value: draft.id,
          },
          locale: 'en',
          user: user.id,
        },
        overrideAccess: true,
        task: 'schedulePublish',
        waitUntil: new Date(currentDate.getTime() + 3000),
      })

      const queuedJob = (
        await nextbase.find({
          collection: 'nextbase-jobs',
          overrideAccess: true,
          where: {
            'input.doc.value': {
              equals: draft.id,
            },
          },
        })
      ).docs[0]

      advancePastScheduledTime()

      const runResponse = await nextbase.jobs.run({ overrideAccess: true })

      expect(runResponse.jobStatus?.[queuedJob.id]?.status).toBe('error-reached-max-retries')

      const retrieved = await nextbase.findByID({
        id: draft.id,
        collection: draftCollectionSlug,
        draft: false,
        overrideAccess: true,
      })

      expect(retrieved._status).toBe('draft')
    })

    test('should not skip a user id of 0 when running scheduled publish jobs', async ({
      nextbase,
    }) => {
      const draft = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          description: 'hello',
          title: 'my doc scheduled with a zero user id',
        },
        draft: true,
        overrideAccess: true,
      })

      const currentDate = new Date()

      await nextbase.jobs.queue({
        input: {
          doc: {
            relationTo: draftCollectionSlug,
            value: draft.id,
          },
          locale: 'en',
          user: {
            relationTo: 'users',
            value: 0,
          },
        },
        overrideAccess: true,
        task: 'schedulePublish',
        waitUntil: new Date(currentDate.getTime() + 3000),
      })

      const queuedJob = (
        await nextbase.find({
          collection: 'nextbase-jobs',
          overrideAccess: true,
          where: {
            'input.doc.value': {
              equals: draft.id,
            },
          },
        })
      ).docs[0]

      advancePastScheduledTime()

      const runResponse = await nextbase.jobs.run({ overrideAccess: true })

      // A `0` id must reach findByID (which fails here) rather than being dropped to an
      // overrideAccess publish, so the doc stays a draft.
      expect(runResponse.jobStatus?.[queuedJob.id]?.status).toBe('error-reached-max-retries')

      const retrieved = await nextbase.findByID({
        id: draft.id,
        collection: draftCollectionSlug,
        draft: false,
        overrideAccess: true,
      })

      expect(retrieved._status).toBe('draft')
    })

    test('should allow collection scheduled unpublish', async ({ nextbase }) => {
      const published = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          _status: 'published',
          description: 'hello',
          title: 'my doc to publish in the future',
        },
        overrideAccess: true,
      })

      expect(published._status).toStrictEqual('published')

      const currentDate = new Date()

      await nextbase.jobs.queue({
        input: {
          type: 'unpublish',
          doc: {
            relationTo: draftCollectionSlug,
            value: published.id,
          },
        },
        overrideAccess: true,
        task: 'schedulePublish',
        waitUntil: new Date(currentDate.getTime() + 3000),
      })

      advancePastScheduledTime()

      await nextbase.jobs.run({ overrideAccess: true })

      const retrieved = await nextbase.findByID({
        id: published.id,
        collection: draftCollectionSlug,
        overrideAccess: true,
      })

      expect(retrieved._status).toStrictEqual('draft')

      await cleanupDocuments({
        collectionSlugs: [draftCollectionSlug, 'nextbase-jobs'],
        nextbase,
      })
    })

    test('should delete scheduled jobs after a document is deleted', async ({ nextbase }) => {
      const draft = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          description: 'hello',
          title: 'my doc to publish in the future',
        },
        draft: true,
        overrideAccess: true,
      })

      expect(draft._status).toStrictEqual('draft')

      const currentDate = new Date()

      await nextbase.jobs.queue({
        input: {
          type: 'publish',
          doc: {
            relationTo: draftCollectionSlug,
            value: draft.id,
          },
        },
        overrideAccess: true,
        task: 'schedulePublish',
        waitUntil: new Date(currentDate.getTime() + 3000),
      })

      await nextbase.delete({
        collection: draftCollectionSlug,
        overrideAccess: true,
        where: {
          id: { equals: draft.id },
        },
      })

      const { docs } = await nextbase.find({
        collection: 'nextbase-jobs',
        overrideAccess: true,
        where: {
          'input.doc.value': {
            equals: draft.id,
          },
        },
      })

      expect(docs[0]).toBeUndefined()

      await cleanupDocuments({
        collectionSlugs: [draftCollectionSlug, 'nextbase-jobs'],
        nextbase,
      })
    })

    test('should delete scheduled jobs after a document is deleted by ID', async ({ nextbase }) => {
      const draft = await nextbase.create({
        collection: draftCollectionSlug,
        data: {
          description: 'hello',
          title: 'my doc to publish in the future',
        },
        draft: true,
        overrideAccess: true,
      })

      expect(draft._status).toStrictEqual('draft')

      const currentDate = new Date()

      await nextbase.jobs.queue({
        input: {
          type: 'publish',
          doc: {
            relationTo: draftCollectionSlug,
            value: draft.id,
          },
        },
        overrideAccess: true,
        task: 'schedulePublish',
        waitUntil: new Date(currentDate.getTime() + 3000),
      })

      await nextbase.delete({
        id: draft.id,
        collection: draftCollectionSlug,
        overrideAccess: true,
      })

      const { docs } = await nextbase.find({
        collection: 'nextbase-jobs',
        overrideAccess: true,
        where: {
          'input.doc.value': {
            equals: draft.id,
          },
        },
      })

      expect(docs[0]).toBeUndefined()

      await cleanupDocuments({
        collectionSlugs: [draftCollectionSlug, 'nextbase-jobs'],
        nextbase,
      })
    })

    test('should allow global scheduled publish', async ({ nextbase }) => {
      const draft = await nextbase.updateGlobal({
        slug: draftGlobalSlug,
        data: {
          _status: 'draft',
          title: 'i will publish',
        },
        draft: true,
        overrideAccess: true,
      })

      expect(draft._status).toStrictEqual('draft')

      await seedGlobalSiblingLocales({
        slug: draftGlobalSlug,
        nextbase,
        title: 'i will publish',
      })

      const currentDate = new Date()

      await nextbase.jobs.queue({
        input: {
          global: draftGlobalSlug,
        },
        overrideAccess: true,
        task: 'schedulePublish',
        waitUntil: new Date(currentDate.getTime() + 3000),
      })

      advancePastScheduledTime()

      await nextbase.jobs.run({ overrideAccess: true })

      const retrieved = await nextbase.findGlobal({
        slug: draftGlobalSlug,
        overrideAccess: true,
      })

      expect(retrieved._status).toStrictEqual('published')
      expect(retrieved.title).toStrictEqual('i will publish')
    })

    test('should allow global scheduled unpublish', async ({ nextbase }) => {
      const draft = await nextbase.updateGlobal({
        slug: draftGlobalSlug,
        data: {
          _status: 'published',
          title: 'i will be a draft',
        },
        overrideAccess: true,
      })

      expect(draft._status).toStrictEqual('published')

      const currentDate = new Date()

      await nextbase.jobs.queue({
        input: {
          type: 'unpublish',
          global: draftGlobalSlug,
        },
        overrideAccess: true,
        task: 'schedulePublish',
        waitUntil: new Date(currentDate.getTime() + 3000),
      })

      advancePastScheduledTime()

      await nextbase.jobs.run({ overrideAccess: true })

      const retrieved = await nextbase.findGlobal({
        slug: draftGlobalSlug,
        overrideAccess: true,
      })

      expect(retrieved._status).toStrictEqual('draft')
      expect(retrieved.title).toStrictEqual('i will be a draft')
    })

    test('should not return _status field when access control denies read', async ({ nextbase }) => {
      // Create a draft global
      const draft = await nextbase.updateGlobal({
        slug: draftGlobalSlug,
        data: {
          _status: 'draft',
          title: 'draft only',
        },
        draft: true,
        overrideAccess: true,
      })

      expect(draft._status).toStrictEqual('draft')

      // Create a request without a user (simulating unauthenticated request)
      // Access control on draftGlobalSlug requires published status when no user
      const req = await createNextbaseRequest({ nextbase })
      req.user = null

      const result = await nextbase.findGlobal({
        slug: draftGlobalSlug,
        overrideAccess: false,
        req,
      })

      // Should return empty object, not {_status: 'draft'}
      // The _status field should not be populated with its default value
      expect(Object.keys(result)).toHaveLength(0)
      expect(result._status).toBeUndefined()
    })

    test.describe('server functions', () => {
      let draftDoc
      let event

      test.beforeEach(async ({ nextbase }) => {
        draftDoc = await nextbase.create({
          collection: draftCollectionSlug,
          data: {
            _status: 'draft',
            description: 'hello',
            title: 'my doc',
          },
          overrideAccess: true,
        })
      })

      test.afterEach(async ({ nextbase }) => {
        await cleanupDocuments({
          collectionSlugs: ['nextbase-jobs', draftCollectionSlug],
          nextbase,
        })
      })

      test.for(['collection', 'global'] as const)(
        'should only load pending scheduled events for the requested %s',
        async (target, { nextbase }) => {
          const req = await createNextbaseRequest({ nextbase, user })
          const date = new Date(Date.now() + 60_000)
          const args = {
            type: 'publish' as const,
            date,
            ...(target === 'collection'
              ? { doc: { relationTo: draftCollectionSlug, value: draftDoc.id } }
              : { global: draftGlobalSlug }),
            req,
          }

          await schedulePublishHandler(args)
          await nextbase.jobs.queue({
            overrideAccess: true,
            task: 'schedulePublish',
            waitUntil: date,
            input: {
              type: 'publish',
              doc: { relationTo: draftCollectionSlug, value: 'unrelated' },
            },
          })
          await nextbase.jobs.queue({
            overrideAccess: true,
            task: 'schedulePublish',
            waitUntil: date,
            input:
              target === 'collection'
                ? { type: 'publish', global: draftGlobalSlug }
                : {
                    type: 'publish',
                    doc: { relationTo: draftCollectionSlug, value: String(draftDoc.id) },
                  },
          })
          const find = vi.spyOn(nextbase.db, 'find')

          try {
            await expect(schedulePublishHandler(args)).resolves.toHaveProperty(
              'error',
              req.i18n.t('version:duplicateScheduledEvent'),
            )
            const index = find.mock.calls.findIndex(([args]) => args.collection === 'nextbase-jobs')
            const result = await find.mock.results[index].value

            expect(result.docs).toHaveLength(1)
            expect(result.docs[0]).not.toHaveProperty('waitUntil', date.toISOString())
          } finally {
            find.mockRestore()
          }
        },
      )

      test('should return a translated error when scheduling fails', async ({ nextbase }) => {
        const req = await createNextbaseRequest({ nextbase, user })
        const queue = vi
          .spyOn(nextbase.jobs, 'queue')
          .mockRejectedValueOnce(new Error('queue unavailable'))

        try {
          await expect(
            schedulePublishHandler({
              type: 'publish',
              date: new Date(Date.now() + 60_000),
              doc: { relationTo: draftCollectionSlug, value: draftDoc.id },
              req,
            }),
          ).resolves.toHaveProperty('error', req.i18n.t('error:unspecific'))
        } finally {
          queue.mockRestore()
        }
      })

      test.for(['collection', 'global'] as const)(
        'should reject duplicate scheduled events for a %s',
        async (target, { nextbase }) => {
          const req = await createNextbaseRequest({ nextbase, user })
          const date = new Date(Date.now() + 60_000)
          const args = {
            type: 'publish' as const,
            date,
            ...(target === 'collection'
              ? { doc: { relationTo: draftCollectionSlug, value: draftDoc.id } }
              : { global: draftGlobalSlug }),
            req,
          }

          await expect(schedulePublishHandler(args)).resolves.not.toHaveProperty('error')
          const result = await schedulePublishHandler({
            ...args,
            ...(target === 'collection'
              ? { doc: { relationTo: draftCollectionSlug, value: String(draftDoc.id) } }
              : {}),
            timezone: 'Europe/London',
          })

          expect(result).toHaveProperty('error', req.i18n.t('version:duplicateScheduledEvent'))
          const jobs = await nextbase.find({
            collection: 'nextbase-jobs',
            overrideAccess: true,
            where: { taskSlug: { equals: 'schedulePublish' } },
          })

          expect(jobs.totalDocs).toBe(1)
        },
      )

      test.for(['time', 'action', 'locale', 'document', 'global'] as const)(
        'should allow scheduled events with a different %s',
        async (difference, { nextbase }) => {
          const req = await createNextbaseRequest({ nextbase, user })
          const date = new Date(Date.now() + 60_000)
          const args = {
            type: 'publish' as const,
            date,
            doc: { relationTo: draftCollectionSlug, value: draftDoc.id },
            req,
          }
          const otherDoc =
            difference === 'document'
              ? await nextbase.create({
                  collection: draftCollectionSlug,
                  data: { title: 'another scheduled document', description: 'another document' },
                  overrideAccess: true,
                })
              : undefined

          await expect(schedulePublishHandler(args)).resolves.not.toHaveProperty('error')
          await expect(
            schedulePublishHandler({
              ...args,
              ...(difference === 'time' ? { date: new Date(date.getTime() + 60_000) } : {}),
              ...(difference === 'action' ? { type: 'unpublish' as const } : {}),
              ...(difference === 'locale' ? { localeToPublish: 'en' } : {}),
              ...(difference === 'document'
                ? { doc: { relationTo: draftCollectionSlug, value: otherDoc!.id } }
                : {}),
              ...(difference === 'global' ? { doc: undefined, global: draftGlobalSlug } : {}),
            }),
          ).resolves.not.toHaveProperty('error')
          const jobs = await nextbase.find({
            collection: 'nextbase-jobs',
            overrideAccess: true,
            where: { taskSlug: { equals: 'schedulePublish' } },
          })

          expect(jobs.totalDocs).toBe(2)
        },
      )

      test.for(['completed', 'failed'] as const)(
        'should allow rescheduling after a previous event has %s',
        async (state, { nextbase }) => {
          const req = await createNextbaseRequest({ nextbase, user })
          const date = new Date(Date.now() + 60_000)
          const args = {
            type: 'publish' as const,
            date,
            doc: { relationTo: draftCollectionSlug, value: draftDoc.id },
            req,
          }

          await schedulePublishHandler(args)
          await nextbase.update({
            collection: 'nextbase-jobs',
            overrideAccess: true,
            data:
              state === 'completed'
                ? { completedAt: new Date().toISOString() }
                : { hasError: true },
            where: { taskSlug: { equals: 'schedulePublish' } },
          })
          await expect(schedulePublishHandler(args)).resolves.not.toHaveProperty('error')
          const jobs = await nextbase.find({
            collection: 'nextbase-jobs',
            overrideAccess: true,
            where: { taskSlug: { equals: 'schedulePublish' } },
          })

          expect(jobs.totalDocs).toBe(2)
        },
      )

      test('should recognize default publish and all-locales events as duplicates', async ({
        nextbase,
      }) => {
        const req = await createNextbaseRequest({ nextbase, user })
        const date = new Date(Date.now() + 60_000)

        await nextbase.db.create({
          collection: 'nextbase-jobs',
          data: {
            taskSlug: 'schedulePublish',
            waitUntil: date.toISOString(),
            input: {
              doc: { relationTo: draftCollectionSlug, value: String(draftDoc.id) },
              locale: 'all',
            },
          },
        })
        const result = await schedulePublishHandler({
          type: 'publish',
          date,
          doc: { relationTo: draftCollectionSlug, value: draftDoc.id },
          req,
        })

        expect(result).toHaveProperty('error', req.i18n.t('version:duplicateScheduledEvent'))
      })

      test('should compare scheduled input values without SQL JSON query restrictions', async ({
        nextbase,
      }) => {
        const req = await createNextbaseRequest({ nextbase, user })
        const args = {
          type: 'publish' as const,
          date: new Date(Date.now() + 60_000),
          doc: { relationTo: draftCollectionSlug, value: draftDoc.id },
          localeToPublish: 'café',
          req,
        }

        await expect(schedulePublishHandler(args)).resolves.not.toHaveProperty('error')
        await expect(schedulePublishHandler(args)).resolves.toHaveProperty(
          'error',
          req.i18n.t('version:duplicateScheduledEvent'),
        )
      })

      test('should create using schedule-publish', async ({ nextbase }) => {
        const currentDate = new Date()

        const req = await createNextbaseRequest({ nextbase, user })

        // use server action to create the event
        await schedulePublishHandler({
          type: 'publish',
          date: new Date(currentDate.getTime() + 3000),
          doc: {
            relationTo: draftCollectionSlug,
            value: draftDoc.id,
          },
          locale: 'all',
          req,
          user,
        })

        // fetch the job
        ;[event] = (
          await nextbase.find({
            collection: 'nextbase-jobs',
            overrideAccess: true,
            where: {
              'input.doc.value': {
                equals: draftDoc.id,
              },
            },
          })
        ).docs
        expect(event).toBeDefined()
      })

      test('should get upcoming scheduled publish events without reading the jobs collection', async ({
        nextbase,
      }) => {
        const req = await createNextbaseRequest({ nextbase, user })

        await schedulePublishHandler({
          type: 'publish',
          date: new Date(Date.now() + 60_000),
          doc: {
            relationTo: draftCollectionSlug,
            value: String(draftDoc.id),
          },
          locale: 'all',
          req,
          user,
        })

        const events = await getUpcomingScheduledPublishHandler({
          id: draftDoc.id,
          collectionSlug: draftCollectionSlug,
          req,
        })

        expect(events).toHaveLength(1)
        expect(events[0]).toMatchObject({
          input: {
            type: 'publish',
          },
        })
        expect(events[0]).not.toHaveProperty('taskSlug')
        expect(events[0]?.input).not.toHaveProperty('user')
      })

      test('should not get scheduled publish events without publish permission', async ({
        nextbase,
      }) => {
        const req = await createNextbaseRequest({ nextbase, user })

        await nextbase.update({
          id: draftDoc.id,
          collection: draftCollectionSlug,
          data: {
            restrictedToUpdate: true,
          },
          overrideAccess: true,
        })

        await expect(
          getUpcomingScheduledPublishHandler({
            id: draftDoc.id,
            collectionSlug: draftCollectionSlug,
            req,
          }),
        ).rejects.toMatchObject({ status: 403 })
      })

      test('should delete using schedule-publish', async ({ nextbase }) => {
        const currentDate = new Date()

        const req = await createNextbaseRequest({ nextbase, user })

        // use server action to create the event
        await schedulePublishHandler({
          type: 'publish',
          date: new Date(currentDate.getTime() + 3000),
          doc: {
            relationTo: draftCollectionSlug,
            value: draftDoc.id,
          },
          locale: 'all',
          req,
          user,
        })

        // fetch the job
        ;[event] = (
          await nextbase.find({
            collection: 'nextbase-jobs',
            overrideAccess: true,
            where: {
              'input.doc.value': {
                equals: draftDoc.id,
              },
            },
          })
        ).docs

        // use server action to delete the event
        await schedulePublishHandler({
          deleteID: event.id,
          req,
          user,
        })

        // fetch the job
        ;[event] = (
          await nextbase.find({
            collection: 'nextbase-jobs',
            overrideAccess: true,
            where: {
              'input.doc.value': {
                equals: String(draftDoc.id),
              },
            },
          })
        ).docs

        expect(event).toBeUndefined()

        await cleanupDocuments({
          collectionSlugs: ['nextbase-jobs', draftCollectionSlug],
          nextbase,
        })
      })

      test('should not queue a new job when deleting a scheduled publish event', async ({
        nextbase,
      }) => {
        const req = await createNextbaseRequest({ nextbase, user })

        await schedulePublishHandler({
          type: 'publish',
          date: new Date(Date.now() + 60_000),
          doc: {
            relationTo: draftCollectionSlug,
            value: draftDoc.id,
          },
          locale: 'all',
          req,
          user,
        })

        const { docs: jobsBeforeDelete } = await nextbase.find({
          collection: 'nextbase-jobs',
          overrideAccess: true,
          where: {
            taskSlug: {
              equals: 'schedulePublish',
            },
          },
        })

        const scheduledJob = jobsBeforeDelete.find(
          (job) => (job.input as JsonObject)?.doc?.value === draftDoc.id,
        )

        expect(scheduledJob).toBeDefined()

        const result = await schedulePublishHandler({
          deleteID: scheduledJob!.id,
          req,
          user,
        })

        const { docs: newJobs } = await nextbase.find({
          collection: 'nextbase-jobs',
          overrideAccess: true,
          where: {
            and: [
              {
                taskSlug: {
                  equals: 'schedulePublish',
                },
              },
              {
                id: {
                  not_in: jobsBeforeDelete.map((job) => job.id),
                },
              },
            ],
          },
        })

        expect(result).not.toHaveProperty('error')
        expect(newJobs).toEqual([])
      })

      test('should not schedule a publish without publish permission', async ({ nextbase }) => {
        const req = await createNextbaseRequest({ nextbase, user })

        await nextbase.update({
          id: draftDoc.id,
          collection: draftCollectionSlug,
          data: {
            restrictedToUpdate: true,
          },
          overrideAccess: true,
        })

        await expect(
          schedulePublishHandler({
            type: 'publish',
            date: new Date(Date.now() + 60_000),
            doc: {
              relationTo: draftCollectionSlug,
              value: String(draftDoc.id),
            },
            req,
            user,
          }),
        ).rejects.toMatchObject({ status: 403 })

        const { totalDocs } = await nextbase.count({
          collection: 'nextbase-jobs',
          overrideAccess: true,
          where: {
            'input.doc.value': {
              equals: String(draftDoc.id),
            },
          },
        })

        expect(totalDocs).toBe(0)
      })

      test('should not cancel a scheduled publish without publish permission', async ({
        nextbase,
      }) => {
        const req = await createNextbaseRequest({ nextbase, user })

        await schedulePublishHandler({
          type: 'unpublish',
          date: new Date(Date.now() + 60_000),
          doc: {
            relationTo: draftCollectionSlug,
            value: String(draftDoc.id),
          },
          req,
          user,
        })

        const [scheduledJob] = (
          await nextbase.find({
            collection: 'nextbase-jobs',
            overrideAccess: true,
            where: {
              'input.doc.value': {
                equals: String(draftDoc.id),
              },
            },
          })
        ).docs

        await nextbase.update({
          id: draftDoc.id,
          collection: draftCollectionSlug,
          data: {
            restrictedToUpdate: true,
          },
          overrideAccess: true,
        })

        await expect(
          schedulePublishHandler({
            deleteID: scheduledJob.id,
            req,
            user,
          }),
        ).rejects.toMatchObject({ status: 403 })

        const result = await nextbase.findByID({
          id: scheduledJob.id,
          collection: 'nextbase-jobs',
          overrideAccess: true,
        })

        expect(result.id).toBe(scheduledJob.id)
      })

      test('should not delete a job that is not a scheduled publish', async ({ nextbase }) => {
        const req = await createNextbaseRequest({ nextbase, user })
        const unrelatedJob = await nextbase.db.create({
          collection: 'nextbase-jobs',
          data: {
            input: {},
            taskSlug: 'inline',
          },
        })

        await expect(
          schedulePublishHandler({
            deleteID: unrelatedJob.id,
            req,
            user,
          }),
        ).rejects.toMatchObject({ status: 403 })

        const result = await nextbase.findByID({
          id: unrelatedJob.id,
          collection: 'nextbase-jobs',
          overrideAccess: true,
        })

        expect(result.id).toBe(unrelatedJob.id)
      })
    })
  })

  test.describe('Publish Individual Locale', () => {
    const collection = localizedCollectionSlug
    const global = localizedGlobalSlug

    test.describe('Collections', () => {
      test.beforeEach(async ({ nextbase }) => {
        await cleanupDocuments({
          collectionSlugs: [collection],
          nextbase,
        })
      })

      test('should save correct doc data when publishing individual locale', async ({
        nextbase,
      }) => {
        // save spanish draft
        const draft1 = await nextbase.create({
          collection: localizedCollectionSlug,
          data: {
            text: 'Spanish draft',
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        // save english draft
        await nextbase.update({
          id: draft1.id,
          collection: localizedCollectionSlug,
          data: {
            description: 'My English description',
            text: 'English draft',
          },
          draft: true,
          locale: 'en',
          overrideAccess: true,
        })

        // save german draft
        await nextbase.update({
          id: draft1.id,
          collection: localizedCollectionSlug,
          data: {
            text: 'German draft',
          },
          draft: true,
          locale: 'de',
          overrideAccess: true,
        })

        // publish only english
        await nextbase.update({
          id: draft1.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
            text: 'English published 1',
          },
          draft: false,
          locale: 'en',
          overrideAccess: true,
        })

        const docWithoutSpanishDraft = await nextbase.findByID({
          id: draft1.id,
          collection: localizedCollectionSlug,
          locale: 'all',
          overrideAccess: true,
        })

        // We're getting the published version,
        // which should not leak any unpublished Spanish content
        // and should retain the English fields that were not explicitly
        // passed in from publishedEN1
        // null (SQL: locale row exists but text is NULL) or undefined (MongoDB) both mean no data
        expect(docWithoutSpanishDraft.text.es ?? null).toBeNull()
        expect(docWithoutSpanishDraft.description.en).toStrictEqual('My English description')

        const docWithSpanishDraft1 = await nextbase.findByID({
          id: draft1.id,
          collection: localizedCollectionSlug,
          draft: true,
          locale: 'all',
          overrideAccess: true,
        })

        // After updating English via specific locale,
        // We should expect to see that Spanish translations were maintained
        expect(docWithSpanishDraft1.text.es).toStrictEqual('Spanish draft')
        expect(docWithSpanishDraft1.text.en).toStrictEqual('English published 1')
        expect(docWithSpanishDraft1.description.en).toStrictEqual('My English description')

        await nextbase.update({
          id: draft1.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
            text: 'English published 2',
          },
          draft: false,
          locale: 'en',
          overrideAccess: true,
        })

        const docWithoutSpanishDraft2 = await nextbase.findByID({
          id: draft1.id,
          collection: localizedCollectionSlug,
          locale: 'all',
          overrideAccess: true,
        })

        // On the second consecutive publish of a specific locale,
        // Make sure we maintain draft data that has never been published
        // even after two + consecutive publish events
        // null (SQL) or undefined (MongoDB) both indicate no published data for this locale
        expect(docWithoutSpanishDraft2.text.es ?? null).toBeNull()
        expect(docWithoutSpanishDraft2.text.en).toStrictEqual('English published 2')
        expect(docWithoutSpanishDraft2.description.en).toStrictEqual('My English description')

        await nextbase.update({
          id: draft1.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'draft',
            text: 'German draft 1',
          },
          draft: true,
          locale: 'de',
          overrideAccess: true,
        })

        const docWithGermanDraft = await nextbase.findByID({
          id: draft1.id,
          collection: localizedCollectionSlug,
          draft: true,
          locale: 'all',
          overrideAccess: true,
        })

        // Make sure we retain the Spanish draft,
        // which may be lost when we create a new draft with German.
        // Update operation should fetch both draft locales as well as published
        // and merge them.
        expect(docWithGermanDraft.text.de).toStrictEqual('German draft 1')
        expect(docWithGermanDraft.text.es).toStrictEqual('Spanish draft')
        expect(docWithGermanDraft.text.en).toStrictEqual('English published 2')

        await nextbase.update({
          id: draft1.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
            text: 'German published 1',
          },
          draft: false,
          locale: 'de',
          overrideAccess: true,
        })

        await nextbase.update({
          id: draft1.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
            text: 'English published 3',
          },
          draft: false,
          locale: 'en',
          overrideAccess: true,
        })

        const finalPublishedNoES = await nextbase.findByID({
          id: draft1.id,
          collection: localizedCollectionSlug,
          locale: 'all',
          overrideAccess: true,
        })

        expect(finalPublishedNoES.text.de).toStrictEqual('German published 1')
        expect(finalPublishedNoES.text.en).toStrictEqual('English published 3')
        // null (SQL) or undefined (MongoDB) both indicate no published data for this locale
        expect(finalPublishedNoES.text.es ?? null).toBeNull()

        const finalDraft = await nextbase.findByID({
          id: draft1.id,
          collection: localizedCollectionSlug,
          draft: true,
          locale: 'all',
          overrideAccess: true,
        })

        expect(finalDraft.text.de).toStrictEqual('German published 1')
        expect(finalDraft.text.en).toStrictEqual('English published 3')
        expect(finalDraft.text.es).toStrictEqual('Spanish draft')

        await nextbase.update({
          id: draft1.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
          },
          overrideAccess: true,
        })

        const finalPublished = await nextbase.findByID({
          id: draft1.id,
          collection: localizedCollectionSlug,
          draft: true,
          locale: 'all',
          overrideAccess: true,
        })

        expect(finalPublished.text.de).toStrictEqual('German published 1')
        expect(finalPublished.text.en).toStrictEqual('English published 3')
        expect(finalPublished.text.es).toStrictEqual('Spanish draft')
      })

      test('should not leak draft data', async ({ nextbase }) => {
        const draft = await nextbase.create({
          collection: localizedCollectionSlug,
          data: {
            text: 'Spanish draft',
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        await nextbase.update({
          id: draft.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
            text: 'English publish',
          },
          draft: false,
          overrideAccess: true,
        })

        const publishedOnlyEN = await nextbase.findByID({
          id: draft.id,
          collection: localizedCollectionSlug,
          locale: 'all',
          overrideAccess: true,
        })

        expect(publishedOnlyEN.text.es ?? null).toBeNull()
        expect(publishedOnlyEN.text.en).toStrictEqual('English publish')
      })

      test('should merge draft data from other locales when publishing all', async ({
        nextbase,
      }) => {
        const draft = await nextbase.create({
          collection: localizedCollectionSlug,
          data: {
            text: 'Spanish draft',
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        await nextbase.update({
          id: draft.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
            text: 'English publish',
          },
          draft: false,
          overrideAccess: true,
        })

        const publishedOnlyEN = await nextbase.findByID({
          id: draft.id,
          collection: localizedCollectionSlug,
          locale: 'all',
          overrideAccess: true,
        })

        expect(publishedOnlyEN.text.es ?? null).toBeNull()
        expect(publishedOnlyEN.text.en).toStrictEqual('English publish')

        const published2 = await nextbase.update({
          id: draft.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
          },
          draft: false,
          overrideAccess: true,
          publishAllLocales: true,
        })

        const publishedAll = await nextbase.findByID({
          id: published2.id,
          collection: localizedCollectionSlug,
          locale: 'all',
          overrideAccess: true,
        })

        expect(publishedAll.text.es).toStrictEqual('Spanish draft')
        expect(publishedAll.text.en).toStrictEqual('English publish')
      })

      test('should publish non-default individual locale', async ({ nextbase }) => {
        const draft = await nextbase.create({
          collection: localizedCollectionSlug,
          data: {
            text: 'Spanish draft',
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        const published = await nextbase.update({
          id: draft.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
            text: 'German publish',
          },
          draft: false,
          locale: 'de',
          overrideAccess: true,
        })

        const publishedOnlyDE = await nextbase.findByID({
          id: published.id,
          collection: localizedCollectionSlug,
          locale: 'all',
          overrideAccess: true,
        })

        expect(publishedOnlyDE.text.es ?? null).toBeNull()
        expect(publishedOnlyDE.text.en ?? null).toBeNull()
        expect(publishedOnlyDE.text.de).toStrictEqual('German publish')
      })

      test('should show correct data in latest version', async ({ nextbase }) => {
        const draft = await nextbase.create({
          collection: localizedCollectionSlug,
          data: {
            text: 'Spanish draft',
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        const published = await nextbase.update({
          id: draft.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
            text: 'English publish',
          },
          draft: false,
          overrideAccess: true,
        })

        const publishedOnlyEN = await nextbase.findByID({
          id: published.id,
          collection: localizedCollectionSlug,
          locale: 'all',
          overrideAccess: true,
        })

        expect(publishedOnlyEN.text.es ?? null).toBeNull()
        expect(publishedOnlyEN.text.en).toStrictEqual('English publish')

        const allVersions = await nextbase.findVersions({
          collection: localizedCollectionSlug,
          locale: 'all',
          overrideAccess: true,
        })

        const versions = allVersions.docs.filter((version) => version.parent === published.id)
        const latestVersion = versions[0].version

        expect(latestVersion.text.es).toStrictEqual('Spanish draft')
        expect(latestVersion.text.en).toStrictEqual('English publish')
      })

      test('should preserve block metadata when publishing specific locale with blocks added after initial save', async ({
        nextbase,
      }) => {
        // Step 1: Create doc without blocks (simulates autosave before blocks are added)
        const draft = await nextbase.create({
          collection: localizedCollectionSlug,
          data: {
            text: 'English draft',
          },
          draft: true,
          locale: 'en',
          overrideAccess: true,
        })

        // Step 2: Update with blocks
        await nextbase.update({
          id: draft.id,
          collection: localizedCollectionSlug,
          data: {
            blocks: [
              {
                array: [],
                blockType: 'block',
              },
            ],
            text: 'English with blocks',
          },
          draft: true,
          locale: 'en',
          overrideAccess: true,
        })

        // Step 3: Publish only English locale
        const published = await nextbase.update({
          id: draft.id,
          collection: localizedCollectionSlug,
          data: {
            _status: 'published',
            blocks: [
              {
                array: [],
                blockType: 'block',
              },
            ],
            text: 'English published with blocks',
          },
          draft: false,
          locale: 'en',
          overrideAccess: true,
        })

        // Blocks should be preserved with blockType intact
        expect(published.blocks).toHaveLength(1)
        expect(published.blocks[0].blockType).toBe('block')
        expect(published.blocks[0].id).toBeDefined()

        // Verify via findByID as well
        const found = await nextbase.findByID({
          id: draft.id,
          collection: localizedCollectionSlug,
          overrideAccess: true,
        })

        expect(found.blocks).toHaveLength(1)
        expect(found.blocks[0].blockType).toBe('block')
        expect(found.blocks[0].id).toBeDefined()
      })
    })

    test.describe('Globals', () => {
      test.beforeEach(async ({ nextbase }) => {
        // Clear global data by resetting to empty values
        await cleanupGlobal({
          globalSlug: global,
          nextbase,
        })
      })
      test('should save correct global data when publishing individual locale', async ({
        nextbase,
      }) => {
        // publish german
        await nextbase.updateGlobal({
          slug: global,
          data: {
            _status: 'published',
            title: 'German published',
          },
          locale: 'de',
          overrideAccess: true,
        })

        // save spanish draft
        await nextbase.updateGlobal({
          slug: global,
          data: {
            content: 'Spanish draft content',
            title: 'Spanish draft',
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        // publish only english
        await nextbase.updateGlobal({
          slug: global,
          data: {
            _status: 'published',
            title: 'Eng published',
          },
          locale: 'en',
          overrideAccess: true,
        })

        const globalData = await nextbase.findGlobal({
          slug: global,
          locale: 'all',
          overrideAccess: true,
        })

        // Expect only previously published data to be present
        expect(globalData.title.es).toBeUndefined()
        expect(globalData.title.en).toStrictEqual('Eng published')
        expect(globalData.title.de).toStrictEqual('German published')
      })

      test('should not leak draft data of a global', async ({ nextbase }) => {
        // save spanish draft
        await nextbase.updateGlobal({
          slug: global,
          data: {
            title: 'Another spanish draft',
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        // publish only english
        await nextbase.updateGlobal({
          slug: global,
          data: {
            _status: 'published',
            title: 'Eng published',
          },
          draft: false,
          locale: 'en',
          overrideAccess: true,
        })

        const globalData = await nextbase.findGlobal({
          slug: global,
          locale: 'all',
          overrideAccess: true,
        })

        // Expect no draft data to be present
        expect(globalData.title.es).toBeUndefined()
        expect(globalData.title.en).toStrictEqual('Eng published')
      })

      test('should merge draft data from other locales when publishing all locales of a global', async ({
        nextbase,
      }) => {
        // save spanish draft
        await nextbase.updateGlobal({
          slug: global,
          data: {
            content: 'Spanish draft content',
            title: 'Spanish draft',
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        // publish only english
        await nextbase.updateGlobal({
          slug: global,
          data: {
            _status: 'published',
            title: 'Eng published',
          },
          locale: 'en',
          overrideAccess: true,
        })

        const publishedOnlyEN = await nextbase.findGlobal({
          slug: global,
          locale: 'all',
          overrideAccess: true,
        })

        expect(publishedOnlyEN.title.es).toBeUndefined()
        expect(publishedOnlyEN.title.en).toStrictEqual('Eng published')

        await nextbase.updateGlobal({
          slug: global,
          data: {
            _status: 'published',
          },
          overrideAccess: true,
          publishAllLocales: true,
        })

        const publishedAll = await nextbase.findGlobal({
          slug: global,
          locale: 'all',
          overrideAccess: true,
        })

        expect(publishedAll.title.es).toStrictEqual('Spanish draft')
        expect(publishedAll.title.en).toStrictEqual('Eng published')
      })

      test('should publish a non-default individual locale of a global', async ({ nextbase }) => {
        // save spanish draft
        await nextbase.updateGlobal({
          slug: global,
          data: {
            content: 'Test span draft content',
            title: 'Test span draft',
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        // publish only german
        await nextbase.updateGlobal({
          slug: global,
          data: {
            _status: 'published',
            title: 'German published',
          },
          locale: 'de',
          overrideAccess: true,
        })

        const globalData = await nextbase.findGlobal({
          slug: global,
          locale: 'all',
          overrideAccess: true,
        })

        // Expect only published data to be present
        expect(globalData.title.es).toBeFalsy()
        expect(globalData.title.de).toStrictEqual('German published')
      })

      test('should show correct data in the latest global version', async ({ nextbase }) => {
        // save spanish draft
        await nextbase.updateGlobal({
          slug: global,
          data: {
            content: 'New spanish draft content',
            title: 'New spanish draft',
          },
          draft: true,
          locale: 'es',
          overrideAccess: true,
        })

        // publish only english
        await nextbase.updateGlobal({
          slug: global,
          data: {
            _status: 'published',
            title: 'New eng',
          },
          draft: false,
          overrideAccess: true,
        })

        const allVersions = await nextbase.findGlobalVersions({
          slug: global,
          locale: 'all',
          overrideAccess: true,
          where: {
            'version._status.en': {
              equals: 'published',
            },
          },
        })

        const versions = allVersions.docs
        const latestVersion = versions[0].version
        expect(latestVersion.title.es).toStrictEqual('New spanish draft')
        expect(latestVersion.title.en).toStrictEqual('New eng')
      })
    })
  })
})
