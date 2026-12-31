import path from 'path'
import { getNextbase, type SanitizedConfig } from 'nextbase'
import { loadEnv } from 'nextbase/node'
import { fileURLToPath } from 'url'

import { setTestEnvPaths } from './__helpers/shared/setTestEnvPaths.js'
import { generateDatabaseAdapter } from './dbAdapters.js'

loadEnv()

const [testConfigDir] = process.argv.slice(2)

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const writeDBAdapter = process.env.WRITE_DB_ADAPTER !== 'false'
process.env.NEXTBASE_DROP_DATABASE = process.env.NEXTBASE_DROP_DATABASE || 'true'

if (process.env.NEXTBASE_DATABASE === 'mongodb' || process.env.NEXTBASE_DATABASE === 'firestore') {
  throw new Error('Not supported')
}

if (writeDBAdapter) {
  generateDatabaseAdapter(process.env.NEXTBASE_DATABASE || 'postgres')
  process.env.WRITE_DB_ADAPTER = 'false'
}

const loadConfig = async (configPath: string): Promise<SanitizedConfig> => {
  return await (
    await import(configPath)
  ).default
}

if (!testConfigDir) {
  throw new Error('Yo must Specify testConfigDir')
}

const testDir = path.resolve(dirname, testConfigDir)
const config = await loadConfig(path.resolve(testDir, 'config.ts'))

setTestEnvPaths(testDir)

const nextbase = await getNextbase({ config })

// await nextbase.db.dropDatabase({ adapter: nextbase.db })

await nextbase.db.generateSchema({
  outputFile: path.resolve(testDir, 'nextbase-generated-schema.ts'),
})

process.exit(0)
