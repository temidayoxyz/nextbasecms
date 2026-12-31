import type { Nextbase } from 'nextbase'

import { randomUUID } from 'node:crypto'
import { getNextbase } from 'nextbase'
import config from '@/nextbase.config'

import { describe, it, beforeAll, expect } from 'vitest'

let nextbase: Nextbase

describe('API', () => {
  beforeAll(async () => {
    const nextbaseConfig = await config
    nextbase = await getNextbase({ config: nextbaseConfig })
  })

  it('dates the first publication and preserves it on later edits', async () => {
    const context = { disableRevalidate: true }
    const title = `Publication ${randomUUID()}`
    const draft = await nextbase.create({
      collection: 'pages',
      context,
      data: {
        _status: 'draft',
        hero: { type: 'none' },
        layout: [{ blockType: 'content', columns: [] }],
        slug: title.toLowerCase().replace(' ', '-'),
        title,
      },
      draft: true,
      overrideAccess: true,
    })

    try {
      expect(draft.publishedAt).toBeFalsy()
      const published = await nextbase.update({
        id: draft.id,
        collection: 'pages',
        context,
        data: { _status: 'published' },
        overrideAccess: true,
      })
      expect(published.publishedAt).toBeTruthy()
      const edited = await nextbase.update({
        id: draft.id,
        collection: 'pages',
        context,
        data: { title: `${title} edited` },
        overrideAccess: true,
      })
      expect(edited.publishedAt).toBe(published.publishedAt)
    } finally {
      await nextbase.delete({ id: draft.id, collection: 'pages', context, overrideAccess: true })
    }
  })

  it('fetches users', async () => {
    const users = await nextbase.find({
      collection: 'users',
      overrideAccess: true,
    })
    expect(users).toBeDefined()
  })
})
