import type { MigrateUpArgs } from '@nextbasecms/db-mongodb'

import { home } from '../seed/home'
import { examplePage } from '../seed/page'
import { examplePageDraft } from '../seed/pageDraft'

export async function up({ nextbase }: MigrateUpArgs): Promise<void> {
  await nextbase.create({
    collection: 'users',
    data: {
      email: 'demo@nextbasecms.com',
      password: 'demo',
    },
    overrideAccess: true,
  })

  const { id: examplePageID } = await nextbase.create({
    collection: 'pages',
    context: {
      skipRevalidate: true,
    },
    data: examplePage as any, // eslint-disable-line
    overrideAccess: true,
  })

  await nextbase.update({
    id: examplePageID,
    collection: 'pages',
    context: {
      skipRevalidate: true,
    },
    data: examplePageDraft as any, // eslint-disable-line
    draft: true,
    overrideAccess: true,
  })

  const homepageJSON = JSON.parse(JSON.stringify(home).replace('{{DRAFT_PAGE_ID}}', examplePageID))

  const { id: homePageID } = await nextbase.create({
    collection: 'pages',
    context: {
      skipRevalidate: true,
    },
    data: homepageJSON,
    overrideAccess: true,
  })

  await nextbase.updateGlobal({
    slug: 'main-menu',
    context: {
      skipRevalidate: true,
    },
    data: {
      navItems: [
        {
          link: {
            type: 'reference',
            label: 'Home',
            reference: {
              relationTo: 'pages',
              value: homePageID,
            },
            url: '',
          },
        },
        {
          link: {
            type: 'reference',
            label: 'Example Page',
            reference: {
              relationTo: 'pages',
              value: examplePageID,
            },
            url: '',
          },
        },
        {
          link: {
            type: 'custom',
            label: 'Dashboard',
            reference: undefined,
            url: 'http://localhost:3000/admin',
          },
        },
      ],
    },
    overrideAccess: true,
  })
}
