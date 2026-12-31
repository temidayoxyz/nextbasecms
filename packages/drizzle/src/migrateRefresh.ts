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

/**
 * Run all migration down functions before running up
 */
export async function migrateRefresh(this: DrizzleAdapter): Promise<MigrationResult> {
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

  const req = await createNextbaseRequest({ nextbase })
  const migrated: string[] = []
  const rolledBack: string[] = []

  // Reverse order of migrations to rollback
  existingMigrations.reverse()

  for (const migration of existingMigrations) {
    try {
      const migrationFile = migrationFiles.find((m) => m.name === migration.name)
      if (!migrationFile) {
        throw new Error(`Migration ${migration.name} not found locally.`)
      }

      nextbase.logger.info({ msg: `Migrating down: ${migration.name}` })
      const start = Date.now()
      await initTransaction(req)
      const db = await getTransaction(this, req)
      await migrationFile.down({ db, nextbase, req })
      nextbase.logger.info({
        msg: `Migrated down:  ${migration.name} (${Date.now() - start}ms)`,
      })

      const tableExists = await migrationTableExists(this, db)
      if (tableExists) {
        await nextbase.delete({
          collection: 'nextbase-migrations',
          overrideAccess: true,
          req,
          where: {
            name: {
              equals: migration.name,
            },
          },
        })
      }
      await commitTransaction(req)
      rolledBack.push(migration.name)
    } catch (err: unknown) {
      await killTransaction(req)
      nextbase.logger.error({
        err,
        msg: parseError(err, `Error running migration ${migration.name}. Rolling back.`),
      })
      throw err
    }
  }

  // Run all migrate up
  for (const migration of migrationFiles) {
    nextbase.logger.info({ msg: `Migrating: ${migration.name}` })
    try {
      const start = Date.now()
      await initTransaction(req)
      await migration.up({ nextbase, req })
      await nextbase.create({
        collection: 'nextbase-migrations',
        data: {
          name: migration.name,
          executed: true,
        },
        overrideAccess: true,
        req,
      })
      await commitTransaction(req)
      migrated.push(migration.name)

      nextbase.logger.info({ msg: `Migrated:  ${migration.name} (${Date.now() - start}ms)` })
    } catch (err: unknown) {
      await killTransaction(req)
      nextbase.logger.error({
        err,
        msg: parseError(err, `Error running migration ${migration.name}. Rolling back.`),
      })
      throw err
    }
  }

  return { migrated, rolledBack }
}
