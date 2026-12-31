import { lexicalEditor, LinkFeature, RelationshipFeature } from '@nextbasecms/richtext-lexical'
import { initI18n } from '@nextbasecms/translations'
import { createNextbaseRequest, initTransaction, killTransaction } from 'nextbase'
import { getLLMInstructions } from 'nextbase/internal'
import { instructionsCollectionSlug, mergeListSearchAndWhere } from 'nextbase/shared'
import { expect, onTestFinished } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { devUser } from '../credentials.js'
import { additionalInstructions, findInstructions, saveAdditionalInstructions } from './helpers.js'
import { hiddenCollectionSlug, hiddenGlobalSlug } from './slugs.js'

test.suite('LLM instructions', { config: './config.ts' }, () => {
  test('should exclude instructions from field-level Lexical relationship and link targets', ({
    config,
  }) => {
    const editor = lexicalEditor({ features: [RelationshipFeature(), LinkFeature()] })({
      config: {
        ...config,
        collections: config.collections.map((collection) =>
          collection.slug === 'pages'
            ? { ...collection, admin: { ...collection.admin, group: false as const } }
            : collection,
        ),
      },
      isRoot: false,
      parentIsLocalized: false,
    })
    const features = editor.editorConfig.resolvedFeatureMap
    const relationships =
      features.get('relationship')!.sanitizedServerFeatureProps.enabledCollectionSlugs
    const linkFields = features.get('link')!.nodes!.find((node) => node.getSubFields)!
      .getSubFields!({})!
    const documentField = linkFields.find(
      (field) => field.type === 'relationship' && field.name === 'doc',
    )

    expect(relationships).toContain('pages')
    expect(relationships).not.toContain(instructionsCollectionSlug)
    expect(documentField).toMatchObject({ relationTo: expect.arrayContaining(['pages']) })
    expect(documentField).toMatchObject({
      relationTo: expect.not.arrayContaining([instructionsCollectionSlug]),
    })
  })

  test('should search and sort instructions by slug regardless of the display language', async ({
    nextbase,
  }) => {
    const collectionConfig = nextbase.collections[instructionsCollectionSlug].config
    const germanReq = await createNextbaseRequest({
      nextbase,
      req: {
        i18n: await initI18n({ config: nextbase.config.i18n, context: 'api', language: 'de' }),
      },
    })

    for (const target of [
      {
        slug: 'pages',
        data: { entitySlug: 'pages', entityType: 'collection' },
        titles: { de: 'Seiten', en: 'Pages' },
      },
      {
        slug: 'site-settings',
        data: { entitySlug: 'site-settings', entityType: 'global' },
        titles: { de: 'Einstellungen', en: 'Site Settings' },
      },
    ] as const) {
      const created = await nextbase.create({
        collection: instructionsCollectionSlug,
        data: target.data,
        overrideAccess: true,
        req: germanReq,
      })
      const stored = await nextbase.db.findOne({
        collection: instructionsCollectionSlug,
        where: { id: { equals: created.id } },
      })

      expect(created.title).toBe(target.titles.de)
      expect(stored).toMatchObject(target.data)
      expect(stored).not.toHaveProperty('title')

      for (const language of ['en', 'de'] as const) {
        const req = await createNextbaseRequest({
          nextbase,
          req: {
            i18n: await initI18n({ config: nextbase.config.i18n, context: 'api', language }),
          },
        })
        const { docs } = await nextbase.find({
          collection: instructionsCollectionSlug,
          overrideAccess: true,
          req,
          where: mergeListSearchAndWhere({ collectionConfig, search: target.slug }),
        })

        expect(docs).toEqual([
          expect.objectContaining({ id: created.id, title: target.titles[language] }),
        ])
      }
    }

    const { docs } = await nextbase.find({
      collection: instructionsCollectionSlug,
      overrideAccess: true,
      req: germanReq,
      sort: 'entitySlug',
    })

    expect(docs.map(({ id }) => id)).toEqual(['collection-pages', 'global-site-settings'])
  })

  test('should display changed config labels without rewriting searchable instructions', async ({
    nextbase,
  }) => {
    const pages = await nextbase.create({
      collection: instructionsCollectionSlug,
      data: { entitySlug: 'pages', entityType: 'collection' },
      overrideAccess: true,
    })
    const settings = await nextbase.create({
      collection: instructionsCollectionSlug,
      data: { entitySlug: 'site-settings', entityType: 'global' },
      overrideAccess: true,
    })
    const pageConfig = nextbase.collections.pages.config
    const settingsConfig = nextbase.config.globals.find(({ slug }) => slug === 'site-settings')!
    const originalLabels = pageConfig.labels
    const originalLabel = settingsConfig.label

    onTestFinished(() => {
      pageConfig.labels = originalLabels
      settingsConfig.label = originalLabel
    })
    pageConfig.labels = { ...originalLabels, plural: 'Articles' }
    settingsConfig.label = 'Website Settings'

    for (const target of [
      { slug: 'pages', doc: pages, title: 'Articles' },
      { slug: 'site-settings', doc: settings, title: 'Website Settings' },
    ] as const) {
      const { docs } = await nextbase.find({
        collection: instructionsCollectionSlug,
        overrideAccess: true,
        where: mergeListSearchAndWhere({
          collectionConfig: nextbase.collections[instructionsCollectionSlug].config,
          search: target.slug,
        }),
      })

      expect(docs).toEqual([
        expect.objectContaining({
          id: target.doc.id,
          title: target.title,
          updatedAt: target.doc.updatedAt,
        }),
      ])
    }
  })

  test('should allow querying an entity slug outside the configured targets', async ({
    nextbase,
  }) => {
    const result = await nextbase.find({
      collection: instructionsCollectionSlug,
      overrideAccess: true,
      where: { entitySlug: { equals: 'removed-target' } },
    })

    expect(result.docs).toEqual([])
  })

  for (const target of [
    { slug: hiddenCollectionSlug, type: 'collection', instructions: 'Keep hidden pages private.' },
    { slug: hiddenGlobalSlug, type: 'global', instructions: 'Preserve hidden settings.' },
    { slug: instructionsCollectionSlug, type: 'collection', instructions: '' },
  ] as const) {
    test(`should return only configured instructions for non-target ${target.slug}`, async ({
      nextbase,
    }) => {
      const req = await createNextbaseRequest({ nextbase })
      const instructions = await getLLMInstructions({
        slug: target.slug,
        type: target.type,
        overrideAccess: true,
        req,
      })

      expect(instructions).toBe(target.instructions)
    })
  }

  test('should return configured instructions when no saved document exists', async ({
    nextbase,
  }) => {
    const req = await createNextbaseRequest({ nextbase })

    expect(
      await nextbase.count({ collection: instructionsCollectionSlug, overrideAccess: true }),
    ).toMatchObject({ totalDocs: 0 })
    await expect(
      getLLMInstructions({ slug: 'pages', type: 'collection', overrideAccess: true, req }),
    ).resolves.toBe(nextbase.collections.pages.config.llmInstructions)
  })

  test('should keep configured instructions when reading saved instructions fails', async ({
    nextbase,
  }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })

    await saveAdditionalInstructions({ entitySlug: 'pages', entityType: 'collection', nextbase })

    const req = await createNextbaseRequest({ nextbase, user })
    const hooks = nextbase.collections[instructionsCollectionSlug].config.hooks
    const originalHooks = hooks.beforeOperation

    onTestFinished(() => {
      hooks.beforeOperation = originalHooks
    })
    hooks.beforeOperation = [
      () => {
        throw new Error('Instructions storage unavailable')
      },
    ]

    await expect(getLLMInstructions({ slug: 'pages', type: 'collection', req })).resolves.toBe(
      nextbase.collections.pages.config.llmInstructions,
    )
  })

  for (const data of [
    { entitySlug: 'unknown-collection', entityType: 'collection' },
    { entitySlug: 'unknown-global', entityType: 'global' },
    { entitySlug: hiddenCollectionSlug, entityType: 'collection' },
    { entitySlug: hiddenGlobalSlug, entityType: 'global' },
    { entitySlug: instructionsCollectionSlug, entityType: 'collection' },
  ] as const) {
    test(`should reject creating instructions for non-target ${JSON.stringify(data)}`, async ({
      nextbase,
    }) => {
      await expect(
        nextbase.create({ collection: instructionsCollectionSlug, data, overrideAccess: true }),
      ).rejects.toMatchObject({
        name: 'ValidationError',
        data: { errors: [expect.objectContaining({ path: 'entitySlug' })] },
      })
    })
  }

  for (const target of [
    { slug: 'pages', type: 'collection', entitySlug: 'pages', entityType: 'collection' },
    { slug: 'site-settings', type: 'global', entitySlug: 'site-settings', entityType: 'global' },
  ] as const) {
    test(`should combine configured and saved ${target.type} instructions as Markdown`, async ({
      nextbase,
    }) => {
      const { user } = await nextbase.login({ collection: 'users', data: devUser })

      await saveAdditionalInstructions({ ...target, nextbase })

      const req = await createNextbaseRequest({ nextbase, user })
      const instructions = await getLLMInstructions({ slug: target.slug, type: target.type, req })
      const configured =
        target.type === 'collection'
          ? nextbase.collections[target.slug].config.llmInstructions
          : nextbase.config.globals.find(({ slug }) => slug === target.slug)?.llmInstructions

      expect(instructions).toBe(
        [configured, 'Keep page summaries under 100 words.'].filter(Boolean).join('\n\n'),
      )
    })
  }

  test('should initialize one instruction document per collection and global without duplicates', async ({
    nextbase,
  }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })
    const findInstructions = () =>
      nextbase.find({
        collection: instructionsCollectionSlug,
        overrideAccess: false,
        pagination: false,
        user,
      })
    const [first, second] = await Promise.all([findInstructions(), findInstructions()])

    expect(first.docs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'collection-pages',
          entitySlug: 'pages',
          entityType: 'collection',
          title: 'Pages',
        }),
        expect.objectContaining({
          id: 'global-site-settings',
          entitySlug: 'site-settings',
          entityType: 'global',
          title: 'Site Settings',
        }),
      ]),
    )
    expect(second.totalDocs).toBe(first.totalDocs)
    expect(new Set(second.docs.map(({ id }) => id)).size).toBe(second.totalDocs)
    expect(nextbase.collections[instructionsCollectionSlug].config.admin.group).toBe(false)
    expect(
      (nextbase.config.plugins ?? []).some((plugin) => plugin.slug === '@nextbasecms/plugin-mcp'),
    ).toBe(false)
  })

  test('should preserve concurrent request properties while isolating sync context', async ({
    nextbase,
  }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })
    const requests = await Promise.all(
      ['first', 'second'].map((caller) =>
        createNextbaseRequest({
          context: { caller },
          nextbase,
          req: new Request(`https://example.test/api/${caller}`, {
            headers: { 'x-request-id': caller },
            method: 'POST',
          }),
          user,
        }),
      ),
    )
    const hooks = nextbase.collections[instructionsCollectionSlug].config.hooks
    const originalHooks = hooks.beforeOperation
    const syncRequests: { header: null | string; method: string; url: string }[] = []

    onTestFinished(() => {
      hooks.beforeOperation = originalHooks
    })
    hooks.beforeOperation = [
      ...(originalHooks ?? []),
      ({ args, req }) => {
        if (req.context.syncLLMInstructions) {
          expect(req.transactionID).toBeFalsy()
          syncRequests.push({
            header: req.headers.get('x-request-id'),
            method: req.method,
            url: req.url,
          })
          req.context.syncOnly = true
        }

        return args
      },
    ]

    await Promise.all(
      requests.map((req) =>
        nextbase.find({ collection: instructionsCollectionSlug, overrideAccess: false, req }),
      ),
    )

    const expectedRequests = requests.map((req) => ({
      header: req.headers.get('x-request-id'),
      method: req.method,
      url: req.url,
    }))

    expect(syncRequests).toEqual(expect.arrayContaining(expectedRequests))
    for (const syncRequest of syncRequests) {
      expect(expectedRequests).toContainEqual(syncRequest)
    }
    for (const req of requests) {
      expect(req.context).toEqual({ caller: req.headers.get('x-request-id') })
    }
  })

  test.options(
    'should keep initialized instructions when a caller rolls back its transaction',
    { db: (adapter) => adapter === 'postgres' || adapter === 'mongodb' },
    async ({ nextbase }) => {
      const { user } = await nextbase.login({ collection: 'users', data: devUser })
      const req = await createNextbaseRequest({ nextbase, user })
      const concurrentReq = await createNextbaseRequest({ nextbase, user })

      onTestFinished(() => killTransaction(req))
      expect(await initTransaction(req)).toBe(true)

      const transactionID = req.transactionID
      const [first, concurrent] = await Promise.all([
        nextbase.find({
          collection: instructionsCollectionSlug,
          depth: 0,
          overrideAccess: false,
          pagination: false,
          req,
        }),
        nextbase.find({
          collection: instructionsCollectionSlug,
          depth: 0,
          overrideAccess: false,
          pagination: false,
          req: concurrentReq,
        }),
      ])

      expect(req.transactionID).toBe(transactionID)
      expect(concurrentReq.transactionID).toBeUndefined()
      await killTransaction(req)

      // An anonymous Local API read bypasses access without triggering another sync.
      const persisted = await nextbase.find({
        collection: instructionsCollectionSlug,
        overrideAccess: true,
      })

      expect(first.totalDocs).toBeGreaterThan(0)
      expect(concurrent.docs.map(({ id }) => id)).toEqual(first.docs.map(({ id }) => id))
      expect(persisted.docs.map(({ id }) => id)).toEqual(first.docs.map(({ id }) => id))
    },
  )

  test('should resolve target metadata when only list columns are selected', async ({
    nextbase,
  }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })
    const { docs } = await nextbase.find({
      collection: instructionsCollectionSlug,
      overrideAccess: false,
      select: { title: true, additionalInstructions: true },
      user,
      where: { entitySlug: { equals: 'pages' }, entityType: { equals: 'collection' } },
    })

    expect(docs).toEqual([expect.objectContaining({ title: 'Pages', entityType: 'collection' })])
  })

  test('should prevent changing a configuration-owned target', async ({ nextbase }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })
    const doc = await findInstructions({
      entitySlug: 'pages',
      entityType: 'collection',
      nextbase,
      user,
    })

    await expect(
      nextbase.update({
        id: doc.id,
        collection: instructionsCollectionSlug,
        data: { entitySlug: 'site-settings', entityType: 'global' },
        overrideAccess: false,
        user,
      }),
    ).rejects.toMatchObject({
      name: 'ValidationError',
      data: {
        errors: [expect.objectContaining({ message: 'The instruction target cannot be changed.' })],
      },
    })
  })

  for (const { data, path } of [
    { data: {}, path: 'entitySlug' },
    { data: { entityType: 'collection' }, path: 'entitySlug' },
    { data: { entitySlug: 'pages' }, path: 'entityType' },
  ] as const) {
    test(`should require ${path} when creating instructions with ${JSON.stringify(data)}`, async ({
      nextbase,
    }) => {
      await expect(
        // @ts-expect-error Deliberately omit required fields to exercise runtime validation.
        nextbase.create({ collection: instructionsCollectionSlug, data, overrideAccess: true }),
      ).rejects.toMatchObject({
        name: 'ValidationError',
        data: { errors: expect.arrayContaining([expect.objectContaining({ path })]) },
      })
    })
  }

  for (const { data, path } of [
    { data: { entitySlug: null }, path: 'entitySlug' },
    { data: { entitySlug: '' }, path: 'entitySlug' },
    { data: { entityType: null }, path: 'entityType' },
  ] as const) {
    test(`should require ${path} when updating instructions with ${JSON.stringify(data)}`, async ({
      nextbase,
    }) => {
      const { user } = await nextbase.login({ collection: 'users', data: devUser })
      const doc = await findInstructions({
        entitySlug: 'pages',
        entityType: 'collection',
        nextbase,
        user,
      })

      await expect(
        nextbase.update({
          id: doc.id,
          collection: instructionsCollectionSlug,
          // @ts-expect-error Deliberately clear required fields to exercise runtime validation.
          data,
          overrideAccess: false,
          user,
        }),
      ).rejects.toMatchObject({
        name: 'ValidationError',
        data: { errors: expect.arrayContaining([expect.objectContaining({ path })]) },
      })
    })
  }

  for (const target of [
    { entitySlug: 'pages', entityType: 'collection' },
    { entitySlug: 'site-settings', entityType: 'global' },
  ] as const) {
    test(`should reject duplicate instructions for ${JSON.stringify(target)}`, async ({
      nextbase,
    }) => {
      await nextbase.create({
        collection: instructionsCollectionSlug,
        data: target,
        overrideAccess: true,
      })

      await expect(
        nextbase.create({
          collection: instructionsCollectionSlug,
          data: target,
          overrideAccess: true,
        }),
      ).rejects.toThrow()
    })

    test(`should preserve the target on a partial update for ${JSON.stringify(target)}`, async ({
      nextbase,
    }) => {
      const updated = await saveAdditionalInstructions({ ...target, nextbase })

      expect(updated).toMatchObject({ ...target, additionalInstructions })
    })
  }

  test('should keep system instructions read-only through the API', async ({ nextbase }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })
    const original = await findInstructions({
      nextbase,
      entitySlug: 'pages',
      entityType: 'collection',
      user,
    })
    const updated = await nextbase.update({
      id: original.id,
      collection: instructionsCollectionSlug,
      data: { systemInstructions: additionalInstructions, title: 'Changed title' },
      overrideAccess: false,
      user,
    })

    expect(updated.systemInstructions).toEqual(original.systemInstructions)
    expect(updated.title).toBe('Pages')
    expect(updated.entityType).toBe('collection')
  })

  test('should leave system instructions empty when none are configured', async ({ nextbase }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })
    const doc = await findInstructions({
      nextbase,
      entitySlug: 'site-settings',
      entityType: 'global',
      user,
    })

    expect(doc.systemInstructions).toBeNull()
  })

  test('should reject anonymous reads and edits', async ({ nextbase }) => {
    const doc = await saveAdditionalInstructions({
      entitySlug: 'pages',
      entityType: 'collection',
      nextbase,
    })

    await expect(
      nextbase.find({ collection: instructionsCollectionSlug, overrideAccess: false, user: null }),
    ).rejects.toThrow()
    await expect(
      nextbase.update({
        id: doc.id,
        collection: instructionsCollectionSlug,
        data: { additionalInstructions },
        overrideAccess: false,
        user: null,
      }),
    ).rejects.toThrow()
  })

  test('should respect configured access when an authenticated user edits instructions', async ({
    nextbase,
  }) => {
    const viewer = await nextbase.create({
      collection: 'users',
      data: { email: 'instructions-viewer@nextbasecms.com', password: 'test' },
      overrideAccess: true,
    })
    const user = { ...viewer, collection: 'users' as const }
    const doc = await findInstructions({
      nextbase,
      entitySlug: 'pages',
      entityType: 'collection',
      user,
    })

    expect(doc.title).toBe('Pages')
    await expect(
      nextbase.update({
        id: doc.id,
        collection: instructionsCollectionSlug,
        data: { additionalInstructions },
        overrideAccess: false,
        user,
      }),
    ).rejects.toThrow()
  })

  test('should prevent users from creating and deleting configuration-owned entries', async ({
    nextbase,
  }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })

    await expect(
      nextbase.create({
        collection: instructionsCollectionSlug,
        data: { entitySlug: 'pages', entityType: 'collection', title: 'Invented' },
        overrideAccess: false,
        user,
      }),
    ).rejects.toThrow()
    const doc = await findInstructions({
      entitySlug: 'pages',
      entityType: 'collection',
      nextbase,
      user,
    })

    await expect(
      nextbase.delete({
        id: doc.id,
        collection: instructionsCollectionSlug,
        overrideAccess: false,
        user,
      }),
    ).rejects.toThrow()
  })
})
