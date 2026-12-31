import { createNextbaseRequest, Forbidden, getAccessResults } from 'nextbase'
import { expect } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { denyHeader, postsSlug, settingsSlug, tenantHeader } from './config.js'

const createRequest = async ({
  headers,
  nextbase,
}: {
  headers: Record<string, string>
  nextbase: Parameters<typeof createNextbaseRequest>[0]['nextbase']
}) =>
  createNextbaseRequest({
    nextbase,
    req: {
      headers: new Headers(headers),
    },
  })

test.suite('baseAccess', { config: './config.ts' }, () => {
  test('should combine base and collection query constraints', async ({ nextbase }) => {
    for (const data of [
      {
        status: 'published',
        tenant: 'tenant-1',
        title: 'visible',
      },
      {
        status: 'draft',
        tenant: 'tenant-1',
        title: 'resource-filtered',
      },
      {
        status: 'published',
        tenant: 'tenant-2',
        title: 'base-filtered',
      },
    ]) {
      await nextbase.create({
        collection: postsSlug,
        data,
        overrideAccess: true,
      })
    }
    const req = await createRequest({
      headers: {
        [tenantHeader]: 'tenant-1',
      },
      nextbase,
    })

    const result = await nextbase.find({
      collection: postsSlug,
      overrideAccess: false,
      req,
    })

    expect(result.docs.map(({ title }) => title)).toEqual(['visible'])
  })

  test('should enforce base access and preserve overrideAccess', async ({ nextbase }) => {
    const req = await createRequest({
      headers: {
        [denyHeader]: 'true',
      },
      nextbase,
    })
    const data = {
      status: 'published',
      tenant: 'tenant-1',
      title: 'created with override',
    }

    await expect(
      nextbase.create({
        collection: postsSlug,
        data,
        overrideAccess: false,
        req,
      }),
    ).rejects.toThrow(Forbidden)

    const doc = await nextbase.create({
      collection: postsSlug,
      data,
      req,
      overrideAccess: true,
    })

    expect(doc.title).toBe(data.title)
  })

  test('should enforce base access for globals', async ({ nextbase }) => {
    const req = await createRequest({
      headers: {
        [denyHeader]: 'true',
      },
      nextbase,
    })

    await expect(
      nextbase.updateGlobal({
        slug: settingsSlug,
        data: {
          title: 'denied',
        },
        overrideAccess: false,
        req,
      }),
    ).rejects.toThrow(Forbidden)
  })

  test('should enforce base access for collection validate operation', async ({ nextbase }) => {
    const req = await createRequest({
      headers: {
        [denyHeader]: 'true',
      },
      nextbase,
    })

    await expect(
      nextbase.validate({
        collection: postsSlug,
        data: {
          status: 'published',
          tenant: 'tenant-1',
          title: 'denied',
        },
        locale: null,
        overrideAccess: false,
        req,
      }),
    ).rejects.toThrow(Forbidden)
  })

  test('should enforce base access for globals validate operation', async ({ nextbase }) => {
    const req = await createRequest({
      headers: {
        [denyHeader]: 'true',
      },
      nextbase,
    })

    await expect(
      nextbase.validateGlobal({
        slug: settingsSlug,
        data: {
          title: 'denied',
        },
        locale: null,
        overrideAccess: false,
        req,
      }),
    ).rejects.toThrow(Forbidden)
  })

  test('should enforce base access for generated collections', async ({ nextbase }) => {
    const req = await createRequest({
      headers: {
        [denyHeader]: 'true',
      },
      nextbase,
    })
    req.user = {
      id: 'admin-user',
      collection: 'users',
      createdAt: new Date().toISOString(),
      email: 'admin@example.com',
      updatedAt: new Date().toISOString(),
    }

    await expect(
      nextbase.create({
        collection: 'users',
        data: {
          email: 'denied@example.com',
          password: 'password',
        },
        overrideAccess: false,
        req,
      }),
    ).rejects.toThrow(Forbidden)
  })

  test('should enforce base admin access in access results', async ({ nextbase }) => {
    const allowedReq = await createRequest({ headers: {}, nextbase })
    allowedReq.user = {
      id: 'admin-user',
      collection: 'users',
      createdAt: new Date().toISOString(),
      email: 'admin@example.com',
      updatedAt: new Date().toISOString(),
    }

    const allowedPermissions = await getAccessResults({ req: allowedReq })

    expect(allowedPermissions.canAccessAdmin).toBe(true)

    const deniedReq = await createRequest({
      headers: {
        [denyHeader]: 'true',
      },
      nextbase,
    })
    deniedReq.user = allowedReq.user

    const deniedPermissions = await getAccessResults({ req: deniedReq })

    expect(deniedPermissions.canAccessAdmin).toBeUndefined()
  })
})
