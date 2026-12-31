import type { Nextbase } from 'nextbase'

import type { BasePostgresAdapter } from '../../types.js'

export type MigrationDB = Pick<BasePostgresAdapter, 'drizzle' | 'execute' | 'schemaName'>

/**
 * A migration's `up` receives the Drizzle handle of the migration transaction, while direct callers
 * may pass the Nextbase adapter. Returns the adapter's `execute({ drizzle, sql })` shape for both,
 * running every statement on the given handle so it stays inside the migration transaction.
 */
export const getMigrationDB = ({ db, nextbase }: { db: any; nextbase: Nextbase }): MigrationDB => {
  if ('drizzle' in db) {
    return db
  }

  const adapter = nextbase.db as unknown as BasePostgresAdapter

  return {
    drizzle: db,
    execute: adapter.execute,
    schemaName: adapter.schemaName,
  }
}
