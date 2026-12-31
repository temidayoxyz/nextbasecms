import type { MigrationResult } from 'nextbase'

import {
  commitTransaction,
  createNextbaseRequest,
  initTransaction,
  killTransaction,
  readMigrationFiles,
} from 'nextbase'
import prompts from 'prompts'

import type { DrizzleAdapter } from './types.js'

import { getTransaction } from './utilities/getTransaction.js'
import { parseError } from './utilities/parseError.js'

/**
 * Drop the current database and run all migrate up functions
 */
export async function migrateFresh(
  this: DrizzleAdapter,
  { forceAcceptWarning = false, shouldPrompt = true },
): Promise<MigrationResult> {
  const { nextbase } = this

  if (forceAcceptWarning === false) {
    if (!shouldPrompt) {
      return { cancelled: true, migrated: [], rolledBack: [] }
    }

    const { confirm: acceptWarning } = await prompts({
      name: 'confirm',
      type: 'confirm',
      initial: false,
      message: `WARNING: This will drop your database and run all migrations. Are you sure you want to proceed?`,
    })

    if (!acceptWarning) {
      return { cancelled: true, migrated: [], rolledBack: [] }
    }
  }

  nextbase.logger.info({
    msg: `Dropping database.`,
  })

  await this.dropDatabase({ adapter: this })

  const migrationFiles = await readMigrationFiles({ nextbase })
  nextbase.logger.debug({
    msg: `Found ${migrationFiles.length} migration files.`,
  })

  const req = await createNextbaseRequest({ nextbase })
  const migrated: string[] = []

  if ('createExtensions' in this && typeof this.createExtensions === 'function') {
    await this.createExtensions()
  }

  // Run all migrate up
  for (const migration of migrationFiles) {
    nextbase.logger.info({ msg: `Migrating: ${migration.name}` })
    try {
      const start = Date.now()
      await initTransaction(req)
      const db = await getTransaction(this, req)
      await migration.up({ db, nextbase, req })
      await nextbase.create({
        collection: 'nextbase-migrations',
        data: {
          name: migration.name,
          batch: 1,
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
        msg: parseError(err, `Error running migration ${migration.name}. Rolling back`),
      })
      throw err
    }
  }

  return { batch: 1, migrated, rolledBack: [] }
}
