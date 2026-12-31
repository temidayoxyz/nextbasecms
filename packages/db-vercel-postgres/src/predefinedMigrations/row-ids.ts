import type { DynamicMigrationTemplate } from 'nextbase'

import { buildDynamicPredefinedRowIDMigration } from '@nextbasecms/drizzle'

export const dynamic: DynamicMigrationTemplate = buildDynamicPredefinedRowIDMigration({
  packageName: '@nextbasecms/db-vercel-postgres',
})
