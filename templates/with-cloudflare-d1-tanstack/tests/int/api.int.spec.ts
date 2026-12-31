import { getNextbase, Nextbase } from 'nextbase'
import config from '@/nextbase.config'

import { describe, it, beforeAll, expect } from 'vitest'

let nextbase: Nextbase

describe('API', () => {
  beforeAll(async () => {
    const nextbaseConfig = await config
    nextbase = await getNextbase({ config: nextbaseConfig })
  })

  it('fetches users', async () => {
    const users = await nextbase.find({
      collection: 'users',
      overrideAccess: true,
    })
    expect(users).toBeDefined()
  })
})
