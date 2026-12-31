import type { BaseDatabaseAdapter, MigrationResult } from '../types.js'

import { commitTransaction } from '../../utilities/commitTransaction.js'
import { createNextbaseRequest } from '../../utilities/createNextbaseRequest.js'
import { initTransaction } from '../../utilities/initTransaction.js'
import { killTransaction } from '../../utilities/killTransaction.js'
import { getMigrations } from './getMigrations.js'
import { readMigrationFiles } from './readMigrationFiles.js'

/**
 * Run all migration down functions before running up
 */
export async function migrateRefresh(this: BaseDatabaseAdapter): Promise<MigrationResult> {
  const { nextbase } = this
  const migrationFiles = await readMigrationFiles({ nextbase })

  const { existingMigrations } = await getMigrations({
    nextbase,
  })

  const req = await createNextbaseRequest({ nextbase })
  const migrated: string[] = []
  const rolledBack: string[] = []

  if (existingMigrations?.length) {
    nextbase.logger.info({
      msg: `Rolling back all ${existingMigrations.length} migration(s).`,
    })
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
        const session = nextbase.db.sessions?.[await req.transactionID!]
        await migrationFile.down({ nextbase, req, session })
        nextbase.logger.info({
          msg: `Migrated down:  ${migration.name} (${Date.now() - start}ms)`,
        })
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
        rolledBack.push(migration.name)
      } catch (err: unknown) {
        await killTransaction(req)
        let msg = `Error running migration ${migration.name}. Rolling back.`
        if (err instanceof Error) {
          msg += ` ${err.message}`
        }
        nextbase.logger.error({
          err,
          msg,
        })
        throw err
      }
    }
  } else {
    nextbase.logger.info({ msg: 'No migrations to rollback.' })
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
      let msg = `Error running migration ${migration.name}. Rolling back.`
      if (err instanceof Error) {
        msg += ` ${err.message}`
      }
      nextbase.logger.error({
        err,
        msg,
      })
      throw err
    }
  }

  return { migrated, rolledBack }
}
