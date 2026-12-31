import type { MigrationResult } from 'nextbase'

import {
  commitTransaction,
  createNextbaseRequest,
  getMigrations,
  initTransaction,
  killTransaction,
  readMigrationFiles,
} from 'nextbase'

import type { DrizzleAdapter } from './types.js'

import { getTransaction } from './utilities/getTransaction.js'
import { migrationTableExists } from './utilities/migrationTableExists.js'
import { parseError } from './utilities/parseError.js'

export async function migrateDown(this: DrizzleAdapter): Promise<MigrationResult> {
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
      const db = await getTransaction(this, req)
      await migrationFile.down({ db, nextbase, req })
      nextbase.logger.info({
        msg: `Migrated down:  ${migrationFile.name} (${Date.now() - start}ms)`,
      })

      const tableExists = await migrationTableExists(this, db)

      if (tableExists) {
        await nextbase.delete({
          id: migration.id,
          collection: 'nextbase-migrations',
          overrideAccess: true,
          req,
        })
      }

      await commitTransaction(req)
      rolledBack.push(migrationFile.name)
    } catch (err: unknown) {
      await killTransaction(req)

      nextbase.logger.error({
        err,
        msg: parseError(err, `Error migrating down ${migrationFile.name}. Rolling back.`),
      })
      throw err
    }
  }

  return { batch: latestBatch, migrated: [], rolledBack }
}
