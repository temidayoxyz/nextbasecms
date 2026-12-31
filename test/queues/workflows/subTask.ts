import type { WorkflowConfig } from 'nextbase'

export const subTaskWorkflow: WorkflowConfig<'subTask'> = {
  slug: 'subTask',
  inputSchema: [
    {
      name: 'message',
      type: 'text',
      required: true,
    },
  ],
  handler: async ({ job, inlineTask }) => {
    await inlineTask('create two docs', {
      task: async ({ input, inlineTask }) => {
        const { newSimple } = await inlineTask('create doc 1', {
          task: async ({ req }) => {
            const newSimple = await req.nextbase.create({
              collection: 'simple',
              req,
              data: {
                title: input.message,
              },
              overrideAccess: true,
            })
            return {
              output: {
                newSimple,
              },
            }
          },
        })

        const { newSimple2 } = await inlineTask('create doc 2', {
          task: async ({ req }) => {
            const newSimple2 = await req.nextbase.create({
              collection: 'simple',
              req,
              data: {
                title: input.message,
              },
              overrideAccess: true,
            })
            return {
              output: {
                newSimple2,
              },
            }
          },
        })
        return {
          output: {
            simpleID1: newSimple.id,
            simpleID2: newSimple2.id,
          },
        }
      },
      input: {
        message: job.input.message,
      },
    })
  },
}
