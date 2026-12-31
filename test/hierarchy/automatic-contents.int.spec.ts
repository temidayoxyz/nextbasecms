import { createNextbaseRequest } from 'nextbase'
import { getHierarchyFieldName } from 'nextbase/shared'
import { expect, vi } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { devUser } from '../credentials.js'
import {
  automaticFoldersSlug as folders,
  automaticMediaSlug as media,
  automaticPagesSlug as pages,
} from './collections/automaticContents.js'

test.suite(
  'Automatic hierarchy contents',
  {
    config: './automatic-contents.config.ts',
    db: (adapter) => !['content-api', 'cosmosdb', 'documentdb', 'firestore'].includes(adapter),
  },
  () => {
    test('should load generated folder contents through the standard joins option', async ({
      nextbase,
    }) => {
      const folder = await nextbase.create({
        collection: folders,
        data: { name: 'Editorial' },
        overrideAccess: true,
      })

      const folderField = getHierarchyFieldName(folders)
      const page = await nextbase.create({
        collection: pages,
        data: { [folderField]: folder.id, title: 'Editorial guide', visible: true },
        overrideAccess: true,
      })
      const photo = await nextbase.create({
        collection: media,
        data: { [folderField]: folder.id, title: 'Garden photos', visible: true },
        overrideAccess: true,
      })

      await nextbase.create({
        collection: pages,
        data: { [folderField]: folder.id, title: 'Internal planning memo', visible: false },
        overrideAccess: true,
      })

      const user = await nextbase.create({
        collection: 'users',
        data: { email: devUser.email, password: devUser.password },
        overrideAccess: true,
      })

      const req = await createNextbaseRequest({ nextbase, user: { ...user, collection: 'users' } })
      const pageReadAccess = vi.spyOn(nextbase.collections[pages].config.access, 'read')
      const folderRead = {
        id: folder.id,
        collection: folders,
        depth: 0,
        overrideAccess: false,
        req,
      } as const

      const ordinary = await nextbase.findByID(folderRead)
      const list = await nextbase.find({
        collection: folders,
        depth: 0,
        joins: {},
        overrideAccess: false,
        req,
      })
      expect(ordinary).toHaveProperty('_h_contents')
      expect(list.docs[0]).toHaveProperty('_h_contents')

      const paged = await nextbase.find({
        collection: folders,
        depth: 0,
        joins: { _h_contents: { count: true, limit: 2, page: 1 } },
        overrideAccess: false,
        req,
      })

      expect(paged.docs[0]?._h_contents).toMatchObject({
        docs: expect.arrayContaining([
          expect.objectContaining({ relationTo: pages, value: page.id }),
          expect.objectContaining({ relationTo: media, value: photo.id }),
        ]),
        hasNextPage: false,
        totalDocs: 2,
      })

      pageReadAccess.mockClear()
      const withoutContents = await nextbase.findByID({
        ...folderRead,
        joins: { _h_contents: false },
      })

      expect(withoutContents._h_contents?.docs ?? []).toEqual([])
      expect(pageReadAccess).not.toHaveBeenCalled()
      pageReadAccess.mockRestore()
    })
  },
)
