import type { Nextbase, NextbaseRequest } from 'nextbase'

import { getMigrationDB, migratePostgresLocalizeStatus } from '@nextbasecms/drizzle/postgres'
import { toSnakeCase } from 'nextbase/migrations'

/**
 * Migrate all collections and globals with per-locale status enabled to use per-locale _status.
 *
 * This migration:
 * 1. Converts version._status from a scalar string to a locale-keyed object for each entity
 * 2. Deletes all snapshot=true rows from each version table
 * 3. Drops the `snapshot` column from each version table
 */
export async function migrateLocalizeStatus({
  db,
  nextbase,
  req,
  sql,
}: {
  db: any
  nextbase: Nextbase
  req: NextbaseRequest
  sql: any
}): Promise<void> {
  if (!nextbase.config.localization) {
    nextbase.logger.info({
      msg: 'Localization not enabled, skipping localize-status migration',
    })
    return
  }

  const collections = nextbase.config.collections.filter(
    (c) =>
      c.versions?.drafts &&
      typeof c.versions.drafts === 'object' &&
      c.versions.drafts.localizeStatus,
  )
  const globals = nextbase.config.globals.filter(
    (g) =>
      g.versions?.drafts &&
      typeof g.versions.drafts === 'object' &&
      g.versions.drafts.localizeStatus,
  )

  nextbase.logger.info({
    msg: `Starting localize-status migration for ${collections.length} collection(s) and ${globals.length} global(s)`,
  })

  for (const collection of collections) {
    await migratePostgresLocalizeStatus({ collectionSlug: collection.slug, db, nextbase, req, sql })
    await _cleanupSnapshotColumn({
      db,
      nextbase,
      sql,
      versionsTable: `_${toSnakeCase(collection.slug)}_v`,
    })
  }

  for (const global of globals) {
    await migratePostgresLocalizeStatus({ db, globalSlug: global.slug, nextbase, req, sql })
    await _cleanupSnapshotColumn({
      db,
      nextbase,
      sql,
      versionsTable: `_${toSnakeCase(global.slug)}_v`,
    })
  }

  nextbase.logger.info({ msg: 'localize-status migration completed successfully' })
}

async function _cleanupSnapshotColumn({
  db: migrationHandle,
  nextbase,
  sql,
  versionsTable,
}: {
  db: any
  nextbase: Nextbase
  sql: any
  versionsTable: string
}): Promise<void> {
  const db: any = getMigrationDB({ db: migrationHandle, nextbase })
  const schemaName = db.schemaName ?? 'public'

  const columnCheck = await db.execute({
    drizzle: db.drizzle,
    sql: sql`
      SELECT EXISTS (
        SELECT FROM information_schema.columns
        WHERE table_schema = ${schemaName}
        AND table_name = ${versionsTable}
        AND column_name = 'snapshot'
      ) as exists
    `,
  })

  if (!columnCheck.rows[0]?.exists) {
    return
  }

  const deleteResult = await db.execute({
    drizzle: db.drizzle,
    sql: sql`
      DELETE FROM ${sql.identifier(versionsTable)} WHERE snapshot = true
    `,
  })

  if (deleteResult.rowCount > 0) {
    nextbase.logger.info({
      msg: `Deleted ${deleteResult.rowCount} snapshot rows from ${versionsTable}`,
    })
  }

  await db.execute({
    drizzle: db.drizzle,
    sql: sql`
      ALTER TABLE ${sql.identifier(versionsTable)} DROP COLUMN snapshot
    `,
  })

  nextbase.logger.info({ msg: `Dropped snapshot column from ${versionsTable}` })
}
