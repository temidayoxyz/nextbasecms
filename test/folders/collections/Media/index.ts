import type { CollectionConfig } from 'nextbase'

import { createFolderField } from 'nextbase'

import { folderSlug } from '../../shared.js'

export const Media: CollectionConfig = {
  slug: 'media',
  fields: [
    {
      name: 'testAdminThumbnail',
      type: 'text',
    },
    createFolderField({
      admin: {
        condition: (data) => data?.testAdminThumbnail !== 'Hide Folder',
      },
      relationTo: folderSlug,
    }),
  ],
  upload: {
    adminThumbnail: ({ doc }) => {
      if (doc.testAdminThumbnail && typeof doc.testAdminThumbnail === 'string') {
        return doc.testAdminThumbnail
      }
      return null
    },
  },
  admin: {
    components: {
      views: {
        conflictingView: {
          Component: '/components/ConflictingView/index.js#ConflictingView',
          exact: true,
          path: '/nextbase-folders',
        },
      },
    },
  },
  versions: false,
}
