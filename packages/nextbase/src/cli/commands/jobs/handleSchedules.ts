import * as z from 'zod/mini'

import { strictObject } from '../../../utilities/zod.js'
import { defineCLICommand } from '../../defineCLICommand.js'

export const createJobsHandleSchedulesCommand = defineCLICommand({
  description: 'Queue due scheduled jobs.',
  handler: async ({ args, getNextbase }) => {
    const nextbase = await getNextbase()

    await nextbase.jobs.handleSchedules(args)
  },
  helpGroup: 'Core commands',
  input: strictObject({
    allQueues: z.optional(z.boolean()).check(z.describe('Handle schedules for all queues.')),
    queue: z.optional(z.string()).check(z.describe('Only handle schedules for this queue.')),
  }),
})
