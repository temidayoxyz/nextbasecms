import { existsSync, rmSync } from 'fs'
import path from 'path'
import { buildConfig, getNextbase } from 'nextbase'
import { fileURLToPath } from 'url'

import { test } from '../../__helpers/int/vitest.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const clearMigrations = () => {
  if (existsSync(path.resolve(dirname, 'migrations'))) {
    rmSync(path.resolve(dirname, 'migrations'), { force: true, recursive: true })
  }
}

test.suite('SQL migrations', { db: (adapter) => adapter === 'postgres' }, () => {
  // If something fails - an error will be thrown.
  test('should up and down migration successfully', async () => {
    clearMigrations()

    const { databaseAdapter } = await import(path.resolve(dirname, '../../databaseAdapter.js'))

    const init = databaseAdapter.init

    // set options
    databaseAdapter.init = ({ nextbase }) => {
      const adapter = init({ nextbase })
      adapter.migrationDir = path.resolve(dirname, 'migrations')
      adapter.push = false
      return adapter
    }

    const config = await buildConfig({
      db: databaseAdapter,
      secret: 'secret',
      collections: [
        {
          slug: 'users',
          auth: true,
          fields: [],
          versions: false,
        },
      ],
    })

    const nextbase = await getNextbase({ config })

    await nextbase.db.createMigration({ nextbase })
    await nextbase.db.migrate()
    await nextbase.db.migrateDown()

    await nextbase.db.dropDatabase({ adapter: nextbase.db })
    await nextbase.destroy()
  })
})
