import type { PostgresAdapter } from '@nextbasecms/db-postgres'
import type { DrizzleAdapter } from '@nextbasecms/drizzle'

import { rmSync } from 'fs'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'path'
import { getNextbase } from 'nextbase'
import { expect } from 'vitest'

import { test } from '../../__helpers/int/vitest.js'
import config from './config.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// path for temp config created after initial migration which should have blocks as json enabled
const tempConfigPath = path.resolve(dirname, 'GENERATED_after_migration.config.ts')

test.suite('migrateToBlocksAsJSON', { db: 'drizzle' }, () => {
  test('should migrate to blocks as json', async () => {
    // seed initital data
    const nextbase = await getNextbase({ config })

    const adapter = nextbase.db as unknown as PostgresAdapter

    rmSync(adapter.migrationDir, { force: true, recursive: true })
    rmSync(tempConfigPath, { force: true })

    // INITIAL MIGRATION

    process.env.NEXTBASE_CONFIG_PATH = path.resolve(dirname, 'config.ts')
    await adapter.createMigration({ nextbase })
    await adapter.migrate()

    // SEED
    const relatedItem = await nextbase.create({
      // @ts-expect-error not generated
      collection: 'relation',
      data: {
        name: 'Related Item 1',
      },
      depth: 0,
      overrideAccess: true,
    })

    // Seed many documents to test batching (250 documents to ensure multiple batches with default size of 100)
    nextbase.logger.info('Seeding posts-batches collection with 250 documents...')
    const batchPosts: number[] = []
    for (let i = 0; i < 1000; i++) {
      const batchPost = await nextbase.create({
        // @ts-expect-error not generated
        collection: 'posts-batches',
        data: {
          title: `Batch Post ${i + 1}`,
          content: [
            {
              blockType: 'textBlock',
              text: `This is batch post content ${i + 1}`,
            },
          ],
        },
        overrideAccess: true,
      })
      batchPosts.push(batchPost.id)
    }
    nextbase.logger.info('Finished seeding posts-batches collection')

    const post = await nextbase.create({
      collection: 'posts',
      data: {
        title: 'Post 1',
        // @ts-expect-error not generated
        content: [
          {
            blockType: 'textBlock',
            text: 'This is a text block',
            relation: relatedItem.id,
            manyRelations: [relatedItem.id],
            select: 'option1',
          },
        ],
      },
      overrideAccess: true,
    })

    const versionedPost = await nextbase.create({
      collection: 'posts-versioned',
      data: {
        title: 'Versioned Post 1',
        // @ts-expect-error not generated
        content: [
          {
            blockType: 'textBlock',
            text: 'This is a text block',
            relation: relatedItem.id,
            manyRelations: [relatedItem.id],
          },
        ],
      },
      overrideAccess: true,
    })

    // create another version of post
    await nextbase.update({
      collection: 'posts-versioned',
      id: versionedPost.id,
      data: {
        title: 'Versioned Post 1 - Updated',
        content: [
          {
            blockType: 'textBlock',
            text: 'This is a text block - updated',
            relation: relatedItem.id,
            manyRelations: [relatedItem.id],
          },
        ],
      },
      overrideAccess: true,
    })

    // and more
    await nextbase.update({
      collection: 'posts-versioned',
      id: versionedPost.id,
      data: {
        title: 'Versioned Post 1 - Updated Again',
      },
      overrideAccess: true,
    })

    await nextbase.updateGlobal({
      slug: 'global',
      data: {
        content: [
          {
            blockType: 'textBlock',
            text: 'Global text block',
          },
        ],
      },
      overrideAccess: true,
    })

    await nextbase.updateGlobal({
      slug: 'global-versioned',
      data: {
        content: [
          {
            blockType: 'textBlock',
            text: 'Global versioned text block',
          },
        ],
      },
      overrideAccess: true,
    })

    await nextbase.updateGlobal({
      slug: 'global-versioned',
      data: {
        content: [
          {
            blockType: 'textBlock',
            text: 'Global versioned text block - updated',
          },
        ],
      },
      overrideAccess: true,
    })

    const currentConfig = readFileSync(path.resolve(dirname, 'config.ts'), 'utf-8')
    writeFileSync(tempConfigPath, currentConfig, 'utf-8')

    process.env.NEXTBASE_CONFIG_PATH = tempConfigPath

    await adapter.createMigration({
      nextbase,
      file: '@nextbasecms/db-postgres/blocks-as-json',
    })

    process.env.NEXTBASE_DROP_DATABASE = 'false'

    // verify config was updated
    {
      const { default: tempConfig } = await import('./GENERATED_after_migration.config.js')
      const tempNextbase = await getNextbase({ config: tempConfig, key: '_temp' })
      const tempDb = tempNextbase.db as unknown as DrizzleAdapter
      expect(tempDb.blocksAsJSON).toBe(true)
      await tempNextbase.destroy()
    }

    await nextbase.destroy()

    const migratedNextbase = await getNextbase({
      config: await import(tempConfigPath).then((mod) => mod.default),
      key: '_migrated',
    })

    await migratedNextbase.db.migrate()

    // verify data was migrated
    const updatedPost = await migratedNextbase.findByID({
      collection: 'posts',
      id: post.id,
      depth: 0,
      overrideAccess: true,
    })

    expect(updatedPost.content).toEqual([
      {
        id: expect.any(String),
        blockName: null,
        blockType: 'textBlock',
        text: 'This is a text block',
        relation: relatedItem.id,
        manyRelations: [relatedItem.id],
        select: 'option1',
      },
    ])

    const updatedVersionedPost = await migratedNextbase.findByID({
      collection: 'posts-versioned',
      id: versionedPost.id,
      depth: 0,
      overrideAccess: true,
    })

    // Verify all batch posts were migrated
    const { totalDocs: batchPostsTotal } = await migratedNextbase.find({
      // @ts-expect-error not generated
      collection: 'posts-batches',
      overrideAccess: true,
      limit: 0,
    })
    expect(batchPostsTotal).toBe(1000)

    // Verify a sample batch post
    const sampleBatchPost = await migratedNextbase.findByID({
      // @ts-expect-error not generated
      collection: 'posts-batches',
      id: batchPosts[500], // Check middle post
      overrideAccess: true,
      depth: 0,
    })
    expect(sampleBatchPost.title).toBe('Batch Post 501')
    expect(sampleBatchPost.content).toEqual([
      {
        id: expect.any(String),
        blockName: null,
        blockType: 'textBlock',
        text: 'This is batch post content 501',
      },
    ])

    expect(updatedVersionedPost.content).toEqual([
      {
        id: expect.any(String),
        blockName: null,
        blockType: 'textBlock',
        text: 'This is a text block - updated',
        relation: relatedItem.id,
        manyRelations: [relatedItem.id],
      },
    ])

    const updatedVersions = await migratedNextbase.findVersions({
      collection: 'posts-versioned',
      limit: 0,
      sort: 'createdAt',
      depth: 0,
      overrideAccess: true,
    })

    expect(updatedVersions.totalDocs).toBe(3)

    expect(updatedVersions.docs[0]?.version.content).toEqual([
      {
        id: expect.any(String),
        blockName: null,
        blockType: 'textBlock',
        text: 'This is a text block',
        relation: relatedItem.id,
        manyRelations: [relatedItem.id],
      },
    ])

    expect(updatedVersions.docs[1]?.version.content).toEqual([
      {
        id: expect.any(String),
        blockName: null,
        blockType: 'textBlock',
        text: 'This is a text block - updated',
        relation: relatedItem.id,
        manyRelations: [relatedItem.id],
      },
    ])

    const updatedGlobal = await migratedNextbase.findGlobal({
      slug: 'global',
      depth: 0,
      overrideAccess: true,
    })

    expect(updatedGlobal.content).toEqual([
      {
        id: expect.any(String),
        blockName: null,
        blockType: 'textBlock',
        text: 'Global text block',
      },
    ])

    const updatedVersionedGlobal = await migratedNextbase.findGlobal({
      slug: 'global-versioned',
      depth: 0,
      overrideAccess: true,
    })

    expect(updatedVersionedGlobal.content).toEqual([
      {
        id: expect.any(String),
        blockName: null,
        blockType: 'textBlock',
        text: 'Global versioned text block - updated',
      },
    ])

    const updatedGlobalVersions = await migratedNextbase.findGlobalVersions({
      slug: 'global-versioned',
      limit: 0,
      sort: 'createdAt',
      depth: 0,
      overrideAccess: true,
    })

    expect(updatedGlobalVersions.totalDocs).toBe(2)

    expect(updatedGlobalVersions.docs[0]?.version.content).toEqual([
      {
        id: expect.any(String),
        blockName: null,
        blockType: 'textBlock',
        text: 'Global versioned text block',
      },
    ])

    await migratedNextbase.destroy()
  })
})
