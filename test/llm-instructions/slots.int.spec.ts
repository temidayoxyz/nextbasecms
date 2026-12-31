import type { Nextbase } from 'nextbase'

import { renderDocumentSlots } from '@nextbasecms/ui/views/Document/renderDocumentSlots'
import { createNextbaseRequest, getAccessResults } from 'nextbase'
import { instructionsCollectionSlug } from 'nextbase/shared'
import { expect, onTestFinished } from 'vitest'

// eslint-disable-next-line nextbase/no-relative-monorepo-imports -- Rebuild access for this test's temporary config.
import { getInstructionsCollection } from '../../packages/nextbase/src/llm-instructions/getInstructionsCollection.js'
// eslint-disable-next-line nextbase/no-relative-monorepo-imports -- Exercise the internal permission lookup without adding a public export for tests.
import { filterLLMInstructionsMenuItems } from '../../packages/ui/src/utilities/filterLLMInstructionsMenuItems.js'
// eslint-disable-next-line nextbase/no-relative-monorepo-imports -- Exercise the internal slot builder without adding a public export for tests.
import { renderListViewSlots } from '../../packages/ui/src/views/List/renderListViewSlots.js'
import { test } from '../__helpers/int/vitest.js'
import { devUser } from '../credentials.js'

test.suite('LLM instructions menu slots', { config: './config.ts' }, () => {
  test('should omit empty list and global menus for users who cannot manage instructions', async ({
    nextbase,
  }) => {
    const viewer = await nextbase.create({
      collection: 'users',
      data: { email: 'viewer@nextbasecms.com', password: 'test' },
      overrideAccess: true,
    })
    const slots = await renderSlots({ nextbase, user: { ...viewer, collection: 'users' } })

    expect(slots.list.listMenuItems).toBeUndefined()
    expect(slots.document.EditMenuItems).toBeUndefined()
  })

  test('should include instruction menus for users who can manage the target', async ({
    nextbase,
  }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })
    const slots = await renderSlots({ nextbase, user })

    expect(slots.list.listMenuItems).toHaveLength(1)
    expect(slots.document.EditMenuItems).toHaveLength(1)
  })

  test('should only include instruction menus for records matching conditional update access', async ({
    nextbase,
  }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })
    const originalOptions = nextbase.config.llmInstructions
    const collectionConfig = nextbase.collections[instructionsCollectionSlug].config
    const originalUpdate = collectionConfig.access.update

    onTestFinished(() => {
      nextbase.config.llmInstructions = originalOptions
      collectionConfig.access.update = originalUpdate
    })
    nextbase.config.llmInstructions = {
      ...originalOptions,
      access: () => ({ id: { equals: 'collection-pages' } }),
    }
    collectionConfig.access.update = getInstructionsCollection({
      config: nextbase.config,
    }).access!.update!

    const slots = await renderSlots({ nextbase, user })

    expect(slots.list.listMenuItems).toHaveLength(1)
    expect(slots.document.EditMenuItems).toBeUndefined()
  })

  test('should preserve the request query when checking instruction menu access', async ({
    nextbase,
  }) => {
    const { user } = await nextbase.login({ collection: 'users', data: devUser })
    const req = await createNextbaseRequest({
      nextbase,
      req: { query: { depth: 1, limit: 10 } },
      user,
    })
    const menuItems = await filterLLMInstructionsMenuItems({
      collectionSlug: 'pages',
      menuItems: ['@nextbasecms/ui#LLMInstructionsMenuItem'],
      permissions: await getAccessResults({ req }),
      req,
    })

    expect(menuItems).toEqual(['@nextbasecms/ui#LLMInstructionsMenuItem'])
    expect(req.query).toEqual({ depth: 1, limit: 10 })
  })

  test('should preserve custom menu items when the instructions item is denied', async ({
    nextbase,
  }) => {
    const viewer = await nextbase.create({
      collection: 'users',
      data: { email: 'viewer@nextbasecms.com', password: 'test' },
      overrideAccess: true,
    })
    const slots = await renderSlots({
      hasCustomItem: true,
      nextbase,
      user: { ...viewer, collection: 'users' },
    })

    expect(slots.list.listMenuItems).toHaveLength(1)
    expect(slots.document.EditMenuItems).toHaveLength(1)
  })
})

const renderSlots = async ({
  hasCustomItem = false,
  nextbase,
  user,
}: {
  hasCustomItem?: boolean
  nextbase: Nextbase
  user: Parameters<typeof createNextbaseRequest>[0]['user']
}) => {
  const req = await createNextbaseRequest({ nextbase, user })
  const permissions = await getAccessResults({ req })
  const collectionConfig = nextbase.collections.pages.config
  const globalConfig = nextbase.config.globals.find(({ slug }) => slug === 'site-settings')!
  const customItems = hasCustomItem ? ['test#MenuItem'] : []
  const locale = { code: 'en', label: 'English' }
  const originalImportMap = nextbase.importMap

  onTestFinished(() => {
    nextbase.importMap = originalImportMap
  })
  nextbase.importMap = {
    ...originalImportMap,
    '@nextbasecms/ui#LLMInstructionsMenuItem': () => null,
    'test#MenuItem': () => null,
  }

  return {
    list: await renderListViewSlots({
      clientProps: {
        collectionSlug: collectionConfig.slug,
        hasCreatePermission: true,
        newDocumentURL: '/admin/collections/pages/create',
        viewType: 'list',
      },
      collectionConfig: {
        ...collectionConfig,
        admin: {
          ...collectionConfig.admin,
          components: {
            ...collectionConfig.admin.components,
            listMenuItems: [
              ...(collectionConfig.admin.components?.listMenuItems ?? []),
              ...customItems,
            ],
          },
        },
      },
      nextbase,
      req,
      serverProps: {
        collectionConfig,
        data: {},
        i18n: req.i18n,
        limit: 10,
        listPreferences: {},
        listSearchableFields: collectionConfig.admin.listSearchableFields,
        locale,
        nextbase,
        permissions,
        server: req.server!,
        user,
      },
    }),
    document: await renderDocumentSlots({
      globalConfig: {
        ...globalConfig,
        admin: {
          ...globalConfig.admin,
          components: {
            ...globalConfig.admin.components,
            edit: {
              ...globalConfig.admin.components?.edit,
              editMenuItems: [
                ...(globalConfig.admin.components?.edit?.editMenuItems ?? []),
                ...customItems,
              ],
            },
          },
        },
      },
      hasSavePermission: true,
      locale,
      permissions,
      req,
      user,
    }),
  }
}
