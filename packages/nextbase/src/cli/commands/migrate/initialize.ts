import type { CLIRuntime } from '../../../config/types.js'
import type { BaseDatabaseAdapter } from '../../../database/types.js'
import type { Nextbase } from '../../../index.js'

export const initializeMigration = async ({
  disableDBConnect = false,
  getNextbase,
}: {
  disableDBConnect?: boolean
  getNextbase: CLIRuntime['getNextbase']
}): Promise<{ adapter: BaseDatabaseAdapter; nextbase: Nextbase }> => {
  process.env.NEXTBASE_MIGRATING = 'true'

  const nextbase = await getNextbase({
    disableDBConnect,
    disableOnInit: true,
  })

  const adapter = nextbase.db

  if (!adapter) {
    throw new Error('No database adapter found')
  }

  return { adapter, nextbase }
}
