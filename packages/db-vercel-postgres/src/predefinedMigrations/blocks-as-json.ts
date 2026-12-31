import type { DynamicMigrationTemplate } from 'nextbase'

import { buildDynamicPredefinedBlocksToJsonMigration } from '@nextbasecms/drizzle'

export const dynamic: DynamicMigrationTemplate = buildDynamicPredefinedBlocksToJsonMigration({
  packageName: '@nextbasecms/db-vercel-postgres',
})
