import { fileURLToPath } from 'url'
import { expect } from 'vitest'

import type { Page } from './nextbase-types.js'

import { test } from '../__helpers/int/vitest.js'
import { pagesSlug } from './shared.js'

let page: Page

test.suite('@nextbasecms/plugin-redirects', { config: './config.ts' }, () => {
  test.beforeEach(async ({ nextbase }) => {
    page = await nextbase.create({
      collection: 'pages',
      data: {
        title: 'Test',
      },
      overrideAccess: true,
    })
  })

  test('should add a redirects collection', async ({ nextbase }) => {
    const redirect = await nextbase.find({
      collection: 'redirects',
      depth: 0,
      limit: 1,
      overrideAccess: true,
    })

    expect(redirect).toBeTruthy()
  })

  test('should add a redirect with to internal page', async ({ nextbase }) => {
    const redirect = await nextbase.create({
      collection: 'redirects',
      data: {
        from: '/test',
        to: {
          type: 'reference',
          reference: {
            relationTo: pagesSlug,
            value: page.id,
          },
        },
        type: '301',
      },
      overrideAccess: true,
    })

    expect(redirect).toBeTruthy()
    expect(redirect.from).toBe('/test')
    expect(redirect.to.reference.value).toMatchObject(page)
  })

  test('should add a redirect with to custom url', async ({ nextbase }) => {
    const redirect = await nextbase.create({
      collection: 'redirects',
      data: {
        from: '/test2',
        to: {
          type: 'custom',
          url: '/test',
        },
        type: '301',
      },
      overrideAccess: true,
    })

    expect(redirect).toBeTruthy()
    expect(redirect.from).toBe('/test2')
    expect(redirect.to.url).toBe('/test')
  })
})
