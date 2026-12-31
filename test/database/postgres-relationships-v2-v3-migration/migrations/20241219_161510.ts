import type { MigrateDownArgs, MigrateUpArgs } from '@nextbasecms/db-postgres'

export async function up({ nextbase }: MigrateUpArgs): Promise<void> {
  // Migration code
}

export async function down({ nextbase }: MigrateDownArgs): Promise<void> {
  // Migration code
}
