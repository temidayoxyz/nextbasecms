import type { Payload } from 'payload'

import { randomUUID } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@/payload.config'

import { describe, it, beforeAll, expect } from 'vitest'

let payload: Payload

describe('API', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  it('dates the first publication and preserves it on later edits', async () => {
    const context = { disableRevalidate: true }
    const title = `Publication ${randomUUID()}`
    const draft = await payload.create({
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
      const published = await payload.update({
        id: draft.id,
        collection: 'pages',
        context,
        data: { _status: 'published' },
        overrideAccess: true,
      })
      expect(published.publishedAt).toBeTruthy()
      const edited = await payload.update({
        id: draft.id,
        collection: 'pages',
        context,
        data: { title: `${title} edited` },
        overrideAccess: true,
      })
      expect(edited.publishedAt).toBe(published.publishedAt)
    } finally {
      await payload.delete({ id: draft.id, collection: 'pages', context, overrideAccess: true })
    }
  })

  it('fetches users', async () => {
    const users = await payload.find({
      collection: 'users',
      overrideAccess: true,
    })
    expect(users).toBeDefined()
  })
})
