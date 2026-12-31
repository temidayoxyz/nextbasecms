import type { TaskConfig } from 'nextbase'

export const EverySecondTask: TaskConfig<'EverySecond'> = {
  schedule: [
    {
      cron: '* * * * * *',
      queue: 'autorunSecond',
      hooks: {
        beforeSchedule: async (args) => {
          const result = await args.defaultBeforeSchedule(args) // Handles verifying that there are no jobs already scheduled or processing
          return {
            ...result,
            input: {
              message: 'This task runs every second',
            },
          }
        },
        afterSchedule: async (args) => {
          await args.defaultAfterSchedule(args) // Handles updating the nextbase-jobs-stats global
          args.req.nextbase.logger.info(
            'EverySecond task scheduled: ' +
              (args.status === 'success'
                ? String(args.job.id)
                : args.status === 'skipped'
                  ? 'skipped'
                  : 'error'),
          )
        },
      },
    },
  ],
  slug: 'EverySecond',
  inputSchema: [
    {
      name: 'message',
      type: 'text',
      required: true,
    },
  ],
  handler: async ({ input, req }) => {
    req.nextbase.logger.info(input.message)

    await req.nextbase.create({
      collection: 'simple',
      data: {
        title: input.message,
      },
      req,
      overrideAccess: true,
    })
    return {
      output: {},
    }
  },
}
