import { DefaultTemplate, MinimalTemplate } from '@nextbasecms/ui/rsc'
import { CollectionCards, DefaultNav, DocumentHeader, Logo } from '@nextbasecms/ui/rsc'
import { HierarchyTypeField, SlugField } from '@nextbasecms/ui'
import type { CollectionConfig } from 'nextbase'

export const widget = { Component: '@nextbasecms/ui/rsc#CollectionCards' }
export const slug: CollectionConfig['fields'][number] = {
  name: 'slug',
  type: 'text',
  admin: {
    components: {
      Field: {
        path: '@nextbasecms/ui#SlugField',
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
