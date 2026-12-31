import { Config } from 'nextbase'

export const seed: NonNullable<Config['onInit']> = async (nextbase): Promise<void> => {
  const tenant1 = await nextbase.create({
    collection: 'tenants',
    data: {
      name: 'Tenant 1',
      slug: 'gold',
      domain: 'gold.localhost',
    },
    overrideAccess: true,
  })

  const tenant2 = await nextbase.create({
    collection: 'tenants',
    data: {
      name: 'Tenant 2',
      slug: 'silver',
      domain: 'silver.localhost',
    },
    overrideAccess: true,
  })

  const tenant3 = await nextbase.create({
    collection: 'tenants',
    data: {
      name: 'Tenant 3',
      slug: 'bronze',
      domain: 'bronze.localhost',
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'users',
    data: {
      email: 'demo@nextbasecms.com',
      password: 'demo',
      roles: ['super-admin'],
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'users',
    data: {
      email: 'tenant1@nextbasecms.com',
      password: 'demo',
      tenants: [
        {
          roles: ['tenant-admin'],
          tenant: tenant1.id,
        },
      ],
      username: 'tenant1',
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'users',
    data: {
      email: 'tenant2@nextbasecms.com',
      password: 'demo',
      tenants: [
        {
          roles: ['tenant-admin'],
          tenant: tenant2.id,
        },
      ],
      username: 'tenant2',
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'users',
    data: {
      email: 'tenant3@nextbasecms.com',
      password: 'demo',
      tenants: [
        {
          roles: ['tenant-admin'],
          tenant: tenant3.id,
        },
      ],
      username: 'tenant3',
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'users',
    data: {
      email: 'multi-admin@nextbasecms.com',
      password: 'demo',
      tenants: [
        {
          roles: ['tenant-admin'],
          tenant: tenant1.id,
        },
        {
          roles: ['tenant-admin'],
          tenant: tenant2.id,
        },
        {
          roles: ['tenant-admin'],
          tenant: tenant3.id,
        },
      ],
      username: 'multi-admin',
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'pages',
    data: {
      slug: 'home',
      tenant: tenant1.id,
      title: 'Page for Tenant 1',
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'pages',
    data: {
      slug: 'home',
      tenant: tenant2.id,
      title: 'Page for Tenant 2',
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'pages',
    data: {
      slug: 'home',
      tenant: tenant3.id,
      title: 'Page for Tenant 3',
    },
    overrideAccess: true,
  })
}
