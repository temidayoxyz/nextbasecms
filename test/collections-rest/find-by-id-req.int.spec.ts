import { createNextbaseRequest } from 'nextbase'
import { expect, vi } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { postsSlug } from './config.js'

test.suite('Collections REST - findByID request', { config: './config.ts' }, () => {
  test('should pass the incoming request to the database adapter', async ({ nextbase }) => {
    const post = await nextbase.create({
      collection: postsSlug,
      data: { title: 'find-by-id-req' },
      overrideAccess: true,
    })
    const req = await createNextbaseRequest({ nextbase })
    const findOneSpy = vi.spyOn(nextbase.db, 'findOne')

    await nextbase.findByID({
      id: post.id,
      collection: postsSlug,
      overrideAccess: true,
      req,
    })

    const findOneReq = findOneSpy.mock.calls[0]?.[0].req

    findOneSpy.mockRestore()

    expect(findOneReq).toBe(req)
  })
})
