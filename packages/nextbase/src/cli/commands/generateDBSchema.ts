import * as z from 'zod/mini'

import { strictObject } from '../../utilities/zod.js'
import { defineCLICommand } from '../defineCLICommand.js'

export const createGenerateDBSchemaCommand = defineCLICommand({
  description: 'Generate the database adapter schema.',
  handler: async ({ args, getNextbase, isJSON }) => {
    const nextbase = await getNextbase({
      disableDBConnect: true,
      disableOnInit: true,
    })

    if (typeof nextbase.db.generateSchema !== 'function') {
      throw new Error(`${nextbase.db.packageName} does not support database schema generation`)
    }

    const result = await nextbase.db.generateSchema({ ...args, log: isJSON ? false : args.log })

    return { result }
  },
  helpGroup: 'Core commands',
  input: strictObject({
    log: z._default(z.boolean(), true).check(z.describe('Log the generated schema.')),
    prettify: z._default(z.boolean(), true).check(z.describe('Prettify the generated schema.')),
  }),
})
