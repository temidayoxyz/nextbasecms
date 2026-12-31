import type { BaseDatabaseAdapter, MigrationResult } from '../types.js'

import { commitTransaction } from '../../utilities/commitTransaction.js'
import { createNextbaseRequest } from '../../utilities/createNextbaseRequest.js'
import { initTransaction } from '../../utilities/initTransaction.js'
import { killTransaction } from '../../utilities/killTransaction.js'
import { getMigrations } from './getMigrations.js'
import { readMigrationFiles } from './readMigrationFiles.js'

export async function migrateReset(this: BaseDatabaseAdapter): Promise<MigrationResult> {
  const { nextbase } = this
  const migrationFiles = await readMigrationFiles({ nextbase })

  const { existingMigrations } = await getMigrations({ nextbase })

  if (!existingMigrations?.length) {
    nextbase.logger.info({ msg: 'No migrations to reset.' })
    return { migrated: [], rolledBack: [] }
  }

  const req = await createNextbaseRequest({ nextbase })

  migrationFiles.reverse()
  const rolledBack: string[] = []

  // Rollback all migrations in order
  for (const migration of migrationFiles) {
    // Create or update migration in database
    const existingMigration = existingMigrations.find(
      (existing) => existing.name === migration.name,
    )
    if (existingMigration) {
      nextbase.logger.info({ msg: `Migrating down: ${migration.name}` })
      try {
        const start = Date.now()
        await initTransaction(req)
        const session = nextbase.db.sessions?.[await req.transactionID!]
        await migration.down({ nextbase, req, session })
        await nextbase.delete({
          collection: 'nextbase-migrations',
          overrideAccess: true,
          req,
          where: {
            id: {
              equals: existingMigration.id,
            },
          },
        })
        await commitTransaction(req)
        rolledBack.push(migration.name)
        nextbase.logger.info({ msg: `Migrated down:  ${migration.name} (${Date.now() - start}ms)` })
      } catch (err: unknown) {
        await killTransaction(req)
        nextbase.logger.error({ err, msg: `Error running migration ${migration.name}` })
        throw err
      }
    }
  }

  // Delete dev migration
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

  return { migrated: [], rolledBack }
}
