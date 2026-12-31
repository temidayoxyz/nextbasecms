import { Button } from '@nextbasecms/ui'
import { DefaultTemplate } from '@nextbasecms/ui/rsc'
import type { CollectionConfig } from 'nextbase'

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

// Plain prose strings that mention the old path but do not match the
// `<package>#<export>` shape must be left untouched.
export const description = '@nextbasecms/next/rsc#CollectionCards is the old path'

export const usage = { Button, DefaultTemplate }
