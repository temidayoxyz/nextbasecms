import { strictObject } from '../../../utilities/zod.js'
import { defineCLICommand } from '../../defineCLICommand.js'
import { initializeMigration } from './initialize.js'

export const createMigrateStatusCommand = defineCLICommand({
  description: 'Show migration status.',
  handler: async ({ getNextbase, isJSON }) => {
    const { adapter, nextbase } = await initializeMigration({ getNextbase })

    const result = await adapter.migrateStatus()

    if (!isJSON) {
      nextbase.logger.info('Done.')
    }

    return result ? { result } : undefined
  },
  helpGroup: 'Migration commands',
  input: strictObject({}),
})
