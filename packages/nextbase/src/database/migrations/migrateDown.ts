import type { BaseDatabaseAdapter, MigrationResult } from '../types.js'

import { commitTransaction } from '../../utilities/commitTransaction.js'
import { createNextbaseRequest } from '../../utilities/createNextbaseRequest.js'
import { initTransaction } from '../../utilities/initTransaction.js'
import { killTransaction } from '../../utilities/killTransaction.js'
import { getMigrations } from './getMigrations.js'
import { readMigrationFiles } from './readMigrationFiles.js'

export async function migrateDown(this: BaseDatabaseAdapter): Promise<MigrationResult> {
  const { nextbase } = this
  const migrationFiles = await readMigrationFiles({ nextbase })

  const { existingMigrations, latestBatch } = await getMigrations({
    nextbase,
  })

  if (!existingMigrations?.length) {
    nextbase.logger.info({ msg: 'No migrations to rollback.' })
    return { migrated: [], rolledBack: [] }
  }

  nextbase.logger.info({
    msg: `Rolling back batch ${latestBatch} consisting of ${existingMigrations.length} migration(s).`,
  })

  const latestBatchMigrations = existingMigrations.filter(({ batch }) => batch === latestBatch)
  const rolledBack: string[] = []

  for (const migration of latestBatchMigrations) {
    const migrationFile = migrationFiles.find((m) => m.name === migration.name)
    if (!migrationFile) {
      throw new Error(`Migration ${migration.name} not found locally.`)
    }

    const start = Date.now()
    const req = await createNextbaseRequest({ nextbase })

    try {
      nextbase.logger.info({ msg: `Migrating down: ${migrationFile.name}` })
      await initTransaction(req)
      const session = nextbase.db.sessions?.[await req.transactionID!]
      await migrationFile.down({ nextbase, req, session })
      nextbase.logger.info({
        msg: `Migrated down:  ${migrationFile.name} (${Date.now() - start}ms)`,
      })
      // Waiting for implementation here
      await nextbase.delete({
        id: migration.id!,
        collection: 'nextbase-migrations',
        overrideAccess: true,
        req,
      })

      await commitTransaction(req)
      rolledBack.push(migrationFile.name)
    } catch (err: unknown) {
      await killTransaction(req)
      nextbase.logger.error({
        err,
        msg: `Error running migration ${migrationFile.name}`,
      })
      throw err
    }
  }

  return { batch: latestBatch, migrated: [], rolledBack }
}
