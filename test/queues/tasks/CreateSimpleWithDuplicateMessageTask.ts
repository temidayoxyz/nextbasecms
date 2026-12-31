import type { TaskConfig } from 'nextbase'

export const CreateSimpleWithDuplicateMessageTask: TaskConfig<'CreateSimpleWithDuplicateMessage'> =
  {
    retries: 2,
    slug: 'CreateSimpleWithDuplicateMessage',
    inputSchema: [
      {
        name: 'message',
        type: 'text',
        required: true,
      },
      {
        name: 'shouldFail',
        type: 'checkbox',
      },
    ],
    outputSchema: [
      {
        name: 'simpleID',
        type: 'text',
        required: true,
      },
    ],
    handler: async ({ input, req }) => {
      if (input.shouldFail) {
        throw new Error('Failed on purpose')
      }
      const newSimple = await req.nextbase.create({
        collection: 'simple',
        req,
        data: {
          title: input.message + input.message,
        },
        overrideAccess: true,
      })
      return {
        output: {
          simpleID: newSimple.id,
        },
      }
    },
  }
