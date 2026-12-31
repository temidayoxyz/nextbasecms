import type { MigrateDownArgs, MigrateUpArgs } from '@nextbasecms/db-postgres'

import { migratePostgresV2toV3 } from '@nextbasecms/db-postgres/migration-utils'

export async function up({ db, nextbase, req }: MigrateUpArgs): Promise<void> {
  await migratePostgresV2toV3({
    // enables logging of changes that will be made to the database
    debug: true,
    nextbase,
    req,
  })
}

export async function down({ db, nextbase, req }: MigrateDownArgs): Promise<void> {
  // Migration code
}
