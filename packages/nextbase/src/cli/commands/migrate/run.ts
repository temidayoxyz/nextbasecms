import * as z from 'zod/mini'

import { strictObject } from '../../../utilities/zod.js'
import { defineCLICommand } from '../../defineCLICommand.js'
import { initializeMigration } from './initialize.js'

export const createMigrateCommand = defineCLICommand({
  description: 'Run pending migrations.',
  handler: async ({ args, getNextbase, isJSON }) => {
    const { adapter, nextbase } = await initializeMigration({ getNextbase })

    const result = await adapter.migrate({
      forceAcceptWarning: args.forceAcceptWarning,
      shouldPrompt: !isJSON,
    })

    if (!isJSON) {
      nextbase.logger.info(result?.cancelled ? 'Cancelled.' : 'Done.')
    }

    return result ? { result } : undefined
  },
  helpGroup: 'Migration commands',
  input: strictObject({
    forceAcceptWarning: z.optional(z.boolean()).check(z.describe('Skip the migration warning.')),
  }),
})
