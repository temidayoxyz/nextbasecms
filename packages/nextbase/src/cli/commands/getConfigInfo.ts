import { getConfigInfoInputSchema } from '../../utilities/sharedInputSchemas.js'
import { defineCLICommand } from '../defineCLICommand.js'
import { printJSON } from './data/utilities.js'

export const createGetConfigInfoCommand = defineCLICommand({
  description: 'Print local collection and global slugs.',
  handler: async ({ getNextbase, isJSON }) => {
    const nextbase = await getNextbase()

    const result = {
      collections: nextbase.config.collections.map(({ slug }) => slug),
      globals: nextbase.config.globals.map(({ slug }) => slug),
    }

    if (!isJSON) {
      printJSON(result)
    }

    return { result }
  },
  helpGroup: 'Data commands',
  input: getConfigInfoInputSchema,
})
