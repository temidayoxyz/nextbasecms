import type { BaseDatabaseAdapter } from '../types.js'

import { commitTransaction } from '../../utilities/commitTransaction.js'
import { createNextbaseRequest } from '../../utilities/createNextbaseRequest.js'
import { initTransaction } from '../../utilities/initTransaction.js'
import { killTransaction } from '../../utilities/killTransaction.js'
import { getMigrations } from './getMigrations.js'
import { readMigrationFiles } from './readMigrationFiles.js'

export const migrate: BaseDatabaseAdapter['migrate'] = async function migrate(
  this: BaseDatabaseAdapter,
  args,
) {
  const { nextbase } = this
  const migrationFiles = args?.migrations || (await readMigrationFiles({ nextbase }))
  const { existingMigrations, latestBatch } = await getMigrations({ nextbase })

  const newBatch = latestBatch + 1
  const migrated: string[] = []

  // Execute 'up' function for each migration sequentially
  for (const migration of migrationFiles) {
    const existingMigration = existingMigrations.find(
      (existing) => existing.name === migration.name,
    )

    // Run migration if not found in database
    if (existingMigration) {
      continue
    }

    const start = Date.now()
    const req = await createNextbaseRequest({ nextbase })

    nextbase.logger.info({ msg: `Migrating: ${migration.name}` })

    try {
      await initTransaction(req)
      const session = nextbase.db.sessions?.[await req.transactionID!]
      await migration.up({ nextbase, req, session })
      nextbase.logger.info({ msg: `Migrated:  ${migration.name} (${Date.now() - start}ms)` })
      await nextbase.create({
        collection: 'nextbase-migrations',
        data: {
          name: migration.name,
          batch: newBatch,
        },
        overrideAccess: true,
        req,
      })
      await commitTransaction(req)
      migrated.push(migration.name)
    } catch (err: unknown) {
      await killTransaction(req)
      nextbase.logger.error({ err, msg: `Error running migration ${migration.name}` })
      throw err
    }
  }

  return {
    ...(migrated.length ? { batch: newBatch } : {}),
    migrated,
    rolledBack: [],
  }
}
