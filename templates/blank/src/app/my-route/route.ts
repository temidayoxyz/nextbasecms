import configPromise from '@nextbase-config'
import { getNextbase } from 'nextbase'

export const GET = async (request: Request) => {
  const nextbase = await getNextbase({
    config: configPromise,
  })

  return Response.json({
    message: 'This is an example of a custom route.',
  })
}
