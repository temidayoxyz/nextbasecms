import type { Nextbase } from 'nextbase'

import config from '@nextbase-config'
import { createNextbaseRequestFromWebRequest, getNextbase } from 'nextbase'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { customEndpointHandler } from '../src/endpoints/customEndpointHandler.js'

let nextbase: Nextbase

afterAll(async () => {
  await nextbase.destroy()
})

beforeAll(async () => {
  nextbase = await getNextbase({ config })
})

describe('Plugin integration tests', () => {
  test('should query custom endpoint added by plugin', async () => {
    const request = new Request('http://localhost:3000/api/my-plugin-endpoint', {
      method: 'GET',
    })

    const nextbaseRequest = await createNextbaseRequestFromWebRequest({ config, request })
    const response = await customEndpointHandler(nextbaseRequest)
    expect(response.status).toBe(200)

    const data = await response.json()
    expect(data).toMatchObject({
      message: 'Hello from custom endpoint',
    })
  })

  test('can create post with custom text field added by plugin', async () => {
    const post = await nextbase.create({
      collection: 'posts',
      data: {
        addedByPlugin: 'added by plugin',
      },
      overrideAccess: true,
    })
    expect(post.addedByPlugin).toBe('added by plugin')
  })

  test('plugin creates and seeds plugin-collection', async () => {
    expect(nextbase.collections['plugin-collection']).toBeDefined()

    const { docs } = await nextbase.find({ collection: 'plugin-collection', overrideAccess: true })

    expect(docs).toHaveLength(1)
  })
})
