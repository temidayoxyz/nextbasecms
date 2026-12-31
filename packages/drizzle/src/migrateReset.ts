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

/**
 * Run all migrate down functions
 */
export async function migrateReset(this: DrizzleAdapter): Promise<MigrationResult> {
  const { nextbase } = this
  const migrationFiles = await readMigrationFiles({ nextbase })

  const { existingMigrations } = await getMigrations({ nextbase })

  if (!existingMigrations?.length) {
    nextbase.logger.info({ msg: 'No migrations to reset.' })
    return { migrated: [], rolledBack: [] }
  }

  const req = await createNextbaseRequest({ nextbase })

  existingMigrations.reverse()
  const rolledBack: string[] = []

  // Rollback all migrations in order
  for (const migration of existingMigrations) {
    const migrationFile = migrationFiles.find((m) => m.name === migration.name)
    try {
      if (!migrationFile) {
        throw new Error(`Migration ${migration.name} not found locally.`)
      }

      const start = Date.now()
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
      let msg = `Error running migration ${migrationFile.name}.`

      if (err instanceof Error) {
        msg += ` ${err.message}`
      }

      await killTransaction(req)
      nextbase.logger.error({
        err,
        msg,
      })
      throw err
    }
  }

  // Delete dev migration

  const tableExists = await migrationTableExists(this)
  if (tableExists) {
    try {
      await nextbase.delete({
        collection: 'nextbase-migrations',
        overrideAccess: true,
        where: {
          batch: {
            equals: -1,
          },
        },
      })
    } catch (err: unknown) {
      nextbase.logger.error({ err, msg: 'Error deleting dev migration' })
      throw err
    }
  }

  return { migrated: [], rolledBack }
}
