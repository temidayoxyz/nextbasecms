import type { CollectionConfig } from 'nextbase'

import { createBreadcrumbsField, createParentField } from '@nextbasecms/plugin-nested-docs'

import { regularUser } from '../../credentials.js'

export const Categories: CollectionConfig = {
  access: {
    read: ({ req }) =>
      req.user?.email === regularUser.email ? { name: { not_equals: 'Archive' } } : true,
  },
  admin: {
    useAsTitle: 'name',
  },
  fields: [
    {
      name: 'name',
      required: true,
      type: 'text',
    },
    createBreadcrumbsField('categories', {
      name: 'categorization',
      admin: {
        description: 'custom',
      },
      fields: [
        {
          name: 'test',
          type: 'text',
        },
      ],
    }),
    createParentField('categories', {
      name: 'owner',
      admin: {
        description: 'custom',
      },
    }),
  ],
  slug: 'categories',
  versions: false,
}
