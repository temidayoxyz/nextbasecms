import {
  countRunnableOrActiveJobsForQueue,
  type TaskConfig,
  type TaskSlug,
  type WorkflowSlug,
} from 'nextbase'

export const EverySecondMax2Task: TaskConfig<'EverySecondMax2'> = {
  schedule: [
    {
      cron: '* * * * * *',
      queue: 'default',
      hooks: {
        beforeSchedule: async ({ queueable, req }) => {
          const runnableOrActiveJobsForQueue = await countRunnableOrActiveJobsForQueue({
            queue: queueable.scheduleConfig.queue,
            req,
            taskSlug: queueable.taskConfig?.slug,
            workflowSlug: queueable.workflowConfig?.slug as WorkflowSlug,
            onlyScheduled: false, // Set to false, used to test it
          })

          return {
            input: {
              message: 'This task runs every second - max 2 per second',
            },
            shouldSchedule: runnableOrActiveJobsForQueue <= 1,
            waitUntil: queueable.waitUntil,
          }
        },
        afterSchedule: async (args) => {
          await args.defaultAfterSchedule(args) // Handles updating the nextbase-jobs-stats global
          args.req.nextbase.logger.info(
            'EverySecondMax2 task scheduled: ' +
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
  slug: 'EverySecondMax2',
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
