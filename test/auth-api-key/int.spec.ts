import { v4 as uuid } from 'uuid'
import { expect } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { devUser } from '../credentials.js'
import {
  apiKeysSlug,
  restrictedRevealableKeysSlug,
  revealableKeysSlug,
  tenantRevealableKeysSlug,
  usersSlug,
} from './shared.js'

test.suite('API key reveal access', { config: './config.ts' }, () => {
  const loginAdmin = async ({ restClient }) => {
    await restClient.login({
      slug: usersSlug,
      credentials: { email: devUser.email, password: devUser.password },
    })
  }

  test('should not backfill recognizable characters from short API keys', async ({ nextbase }) => {
    const apiKey = 'short-key'
    const result = await nextbase.create({
      collection: apiKeysSlug,
      data: { apiKey },
      overrideAccess: true,
    })
    const originalUpdateOne = nextbase.db.updateOne
    let backfillCount = 0

    nextbase.db.updateOne = async (args) => {
      if (args.collection === apiKeysSlug && 'apiKeyLast4' in args.data) {
        backfillCount++
      }

      return originalUpdateOne.call(nextbase.db, args)
    }

    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        const { user } = await nextbase.auth({
          headers: new Headers({ Authorization: `${apiKeysSlug} API-Key ${apiKey}` }),
        })

        expect(user?.id).toBe(result.id)
      }
    } finally {
      nextbase.db.updateOne = originalUpdateOne
    }

    expect(result.apiKeyLast4).toBe('••••')
    expect(backfillCount).toBe(0)
  })

  test('should revoke API keys for submitted invalid or empty values', async ({ nextbase }) => {
    for (const apiKeyValue of [null, '', 0, true, {}, []]) {
      const user = await nextbase.create({
        collection: apiKeysSlug,
        data: { apiKey: uuid() },
        overrideAccess: true,
      })

      await nextbase.update({
        id: user.id,
        collection: apiKeysSlug,
        data: { apiKey: apiKeyValue } as never,
        overrideAccess: true,
      })

      const storedUser = await nextbase.db.findOne({
        collection: apiKeysSlug,
        req: {},
        where: { id: { equals: user.id } },
      })

      expect(storedUser?.apiKey).toBeNull()
      expect(storedUser?.apiKeyIndex).toBeNull()
      expect(storedUser?.apiKeyLast4).toBeNull()
    }
  })

  test('should preserve API key fields for explicitly undefined values', async ({ nextbase }) => {
    const apiKey = uuid()
    const user = await nextbase.create({
      collection: apiKeysSlug,
      data: { apiKey },
      overrideAccess: true,
    })

    await nextbase.update({
      id: user.id,
      collection: apiKeysSlug,
      data: { apiKey: undefined },
      overrideAccess: true,
    })

    const storedUser = await nextbase.db.findOne({
      collection: apiKeysSlug,
      req: {},
      where: { id: { equals: user.id } },
    })

    expect(nextbase.decrypt(storedUser?.apiKey as string)).toBe(apiKey)
    expect(storedUser?.apiKeyIndex).toBeTypeOf('string')
    expect(storedUser?.apiKeyLast4).toBe(apiKey.slice(-4))
  })

  test('should not inject the reveal endpoint by default', async ({ nextbase, restClient }) => {
    await loginAdmin({ nextbase, restClient })
    const apiKeyUser = await nextbase.create({
      collection: apiKeysSlug,
      data: { apiKey: uuid() },
      overrideAccess: true,
    })
    const response = await restClient.POST(`/${apiKeysSlug}/${apiKeyUser.id}/api-key/reveal`)

    expect(response.status).toBe(404)
  })

  test('should reject unauthenticated reveal requests', async ({ restClient }) => {
    const response = await restClient.POST(`/${revealableKeysSlug}/example/api-key/reveal`, {
      auth: false,
    })

    expect(response.status).toBe(403)
  })

  test('should reject authenticated users without admin access', async ({
    nextbase,
    restClient,
  }) => {
    const apiKey = uuid()
    await nextbase.create({ collection: apiKeysSlug, data: { apiKey }, overrideAccess: true })
    const revealableKey = await nextbase.create({
      collection: revealableKeysSlug,
      data: { apiKey: uuid() },
      overrideAccess: true,
    })

    const response = await restClient.POST(
      `/${revealableKeysSlug}/${revealableKey.id}/api-key/reveal`,
      {
        auth: false,
        headers: { Authorization: `${apiKeysSlug} API-Key ${apiKey}` },
      },
    )

    expect(response.status).toBe(403)
  })

  test('should not reveal a key for a document outside collection read access', async ({
    nextbase,
    restClient,
  }) => {
    await loginAdmin({ nextbase, restClient })
    const revealableKey = await nextbase.create({
      collection: restrictedRevealableKeysSlug,
      data: { apiKey: uuid(), denyCollectionReadAccess: true },
      overrideAccess: true,
    })
    const response = await restClient.POST(
      `/${restrictedRevealableKeysSlug}/${revealableKey.id}/api-key/reveal`,
    )

    expect(response.status).toBe(404)
  })

  test('should respect the API key update access override when revealing', async ({
    nextbase,
    restClient,
  }) => {
    await loginAdmin({ nextbase, restClient })
    const revealableKey = await nextbase.create({
      collection: restrictedRevealableKeysSlug,
      data: { apiKey: uuid(), denyAPIKeyUpdateAccess: true },
      overrideAccess: true,
    })
    const response = await restClient.POST(
      `/${restrictedRevealableKeysSlug}/${revealableKey.id}/api-key/reveal`,
    )

    expect(response.status).toBe(403)
  })

  test('should pass an access-filtered document to API key update access', async ({
    nextbase,
    restClient,
  }) => {
    await loginAdmin({ nextbase, restClient })
    const apiKey = uuid()
    const revealableKey = await nextbase.create({
      collection: restrictedRevealableKeysSlug,
      data: { apiKey },
      overrideAccess: true,
    })
    const response = await restClient.POST(
      `/${restrictedRevealableKeysSlug}/${revealableKey.id}/api-key/reveal`,
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    await expect(response.json()).resolves.toEqual({ apiKey })
  })

  test('should evaluate data-based collection update access against the stored document', async ({
    nextbase,
    restClient,
  }) => {
    await loginAdmin({ nextbase, restClient })
    const apiKey = uuid()
    const matching = await nextbase.create({
      collection: tenantRevealableKeysSlug,
      data: { apiKey, tenant: 'match' },
      overrideAccess: true,
    })
    const mismatched = await nextbase.create({
      collection: tenantRevealableKeysSlug,
      data: { apiKey: uuid(), tenant: 'other' },
      overrideAccess: true,
    })

    const allowed = await restClient.POST(
      `/${tenantRevealableKeysSlug}/${matching.id}/api-key/reveal`,
    )
    const denied = await restClient.POST(
      `/${tenantRevealableKeysSlug}/${mismatched.id}/api-key/reveal`,
    )

    expect(allowed.status).toBe(200)
    await expect(allowed.json()).resolves.toEqual({ apiKey })
    expect(denied.status).toBe(403)
  })

  test('should not reveal a key without collection update access', async ({
    nextbase,
    restClient,
  }) => {
    await loginAdmin({ nextbase, restClient })
    const revealableKey = await nextbase.create({
      collection: restrictedRevealableKeysSlug,
      data: { apiKey: uuid(), denyCollectionUpdateAccess: true },
      overrideAccess: true,
    })
    const response = await restClient.POST(
      `/${restrictedRevealableKeysSlug}/${revealableKey.id}/api-key/reveal`,
    )

    expect(response.status).toBe(403)
  })
})
