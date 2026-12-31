import type { MigrateUpArgs } from '@nextbasecms/db-mongodb'

import type { Page } from '../nextbase-types'
import { DefaultDocumentIDType } from 'nextbase'

export const home = (id: DefaultDocumentIDType): Partial<Page> => ({
  slug: 'home',
  richText: [
    {
      type: 'h1',
      children: [
        {
          text: 'Nextbase Live Preview Example',
        },
      ],
    },
    {
      children: [
        { text: 'This is a ' },
        {
          type: 'link',
          children: [{ text: 'Next.js' }],
          linkType: 'custom',
          newTab: true,
          url: 'https://nextjs.org',
        },
        { text: " app made explicitly for Nextbase's " },
        {
          type: 'link',
          children: [{ text: 'Live Preview Example' }],
          linkType: 'custom',
          newTab: true,
          url: 'https://example.invalid/nextbase/tree/master/examples/live-preview/nextbase',
        },
        { text: '. With ' },
        {
          type: 'link',
          children: [{ text: 'Live Preview' }],
          newTab: true,
          url: '/docs/live-preview/overview',
        },
        {
          text: ' you can edit this page in the admin panel and see the changes reflected here in real time.',
        },
        ...(id
          ? [
              {
                text: ' To get started, visit ',
              },
              {
                type: 'link',
                children: [{ text: 'this page' }],
                linkType: 'custom',
                newTab: true,
                url: `/admin/collections/pages/${id}/preview`,
              },
              { text: '.' },
            ]
          : []),
      ],
    },
  ],
  title: 'Home',
})

export const examplePage: Partial<Page> = {
  slug: 'example-page',
  richText: [
    {
      type: 'h1',
      children: [
        {
          text: 'Example Page',
        },
      ],
    },
    {
      children: [
        {
          text: 'This is an example page. You can edit this page in the Admin panel and see the changes reflected here in real time.',
        },
      ],
    },
  ],
  title: 'Example Page',
}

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
    data: examplePage as any, // eslint-disable-line
    overrideAccess: true,
  })

  const { id: ogHomePageID } = await nextbase.create({
    collection: 'pages',
    data: {
      title: 'Home',
      richText: [],
    },
    overrideAccess: true,
  })

  const { id: homePageID } = await nextbase.update({
    id: ogHomePageID,
    collection: 'pages',
    data: home(ogHomePageID),
    overrideAccess: true,
  })

  await nextbase.updateGlobal({
    slug: 'main-menu',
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
            url: '/admin',
          },
        },
      ],
    },
    overrideAccess: true,
  })
}
