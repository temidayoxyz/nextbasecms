import { DefaultTemplate, MinimalTemplate } from '@nextbasecms/next/templates'
import { CollectionCards, DefaultNav, DocumentHeader, Logo } from '@nextbasecms/next/rsc'
import { HierarchyTypeField, SlugField } from '@nextbasecms/next/client'
import type { CollectionConfig } from 'nextbase'

export const widget = { Component: '@nextbasecms/next/rsc#CollectionCards' }
export const slug: CollectionConfig['fields'][number] = {
  name: 'slug',
  type: 'text',
  admin: {
    components: {
      Field: {
        path: '@nextbasecms/next/client#SlugField',
      },
    },
  },
}

export {
  DefaultTemplate,
  MinimalTemplate,
  CollectionCards,
  DefaultNav,
  DocumentHeader,
  Logo,
  HierarchyTypeField,
  SlugField,
}
