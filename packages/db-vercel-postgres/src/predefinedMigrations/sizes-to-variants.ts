import type { DynamicMigrationTemplate } from 'nextbase'

import { buildDynamicPredefinedSizesToVariantsMigration } from '@nextbasecms/drizzle'

export const dynamic: DynamicMigrationTemplate = buildDynamicPredefinedSizesToVariantsMigration({
  packageName: '@nextbasecms/db-vercel-postgres',
})
