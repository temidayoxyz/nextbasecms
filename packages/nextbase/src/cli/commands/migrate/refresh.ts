import { strictObject } from '../../../utilities/zod.js'
import { defineCLICommand } from '../../defineCLICommand.js'
import { initializeMigration } from './initialize.js'

export const createMigrateRefreshCommand = defineCLICommand({
  description: 'Roll back and re-run the latest migration batch.',
  handler: async ({ getNextbase, isJSON }) => {
    const { adapter, nextbase } = await initializeMigration({ getNextbase })

    const result = await adapter.migrateRefresh()

    if (!isJSON) {
      nextbase.logger.info('Done.')
    }

    return result ? { result } : undefined
  },
  helpGroup: 'Migration commands',
  input: strictObject({}),
})
