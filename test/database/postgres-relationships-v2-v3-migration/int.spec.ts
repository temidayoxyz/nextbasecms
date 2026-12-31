import path from 'path'
import { buildConfig, getNextbase } from 'nextbase'
import { fileURLToPath } from 'url'
import { expect } from 'vitest'

import { test } from '../../__helpers/int/vitest.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

test.suite(
  'Postgres relationships v2-v3 migration',
  { db: (adapter) => adapter === 'postgres' },
  () => {
    test('should execute relationships v2-v3 migration', async () => {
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
            // Disable authorship so the runtime schema matches the pre-authorship committed migrations.
            authorship: false,
            auth: true,
            fields: [],
            versions: false,
          },
        ],
      })

      const nextbase = await getNextbase({ config })

      let hasErr = false

      await nextbase.db.migrate().catch(() => {
        hasErr = true
      })

      expect(hasErr).toBeFalsy()

      await nextbase.db.dropDatabase({ adapter: nextbase.db })
      await nextbase.destroy()
    })
  },
)
