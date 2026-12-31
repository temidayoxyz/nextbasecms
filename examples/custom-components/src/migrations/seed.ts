import type { MigrateUpArgs } from '@nextbasecms/db-mongodb'

export async function up({ nextbase }: MigrateUpArgs): Promise<void> {
  await nextbase.create({
    collection: 'users',
    data: {
      email: 'demo@nextbasecms.com',
      password: 'demo',
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'custom-fields',
    data: {
      title: 'Custom Fields',
    },
    overrideAccess: true,
  })
}
