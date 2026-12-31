import configPromise from '@nextbase-config'
import { getNextbase } from 'nextbase'

export const Page = async ({ params, searchParams }) => {
  const nextbase = await getNextbase({
    config: configPromise,
  })
  return <div>test ${nextbase?.config?.collections?.length}</div>
}

export default Page
