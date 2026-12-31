import type { TaskHandler } from 'nextbase'

export const externalTaskHandler: TaskHandler<'ExternalTask'> = async ({ input, req }) => {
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
      simpleID: newSimple.id,
    },
  }
}
