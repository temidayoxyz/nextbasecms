import config from '@nextbase-config'
import { type CollectionSlug, getNextbase } from 'nextbase'

export const getDocs = async <T>(collection: CollectionSlug): Promise<T[]> => {
  const nextbase = await getNextbase({ config })

  try {
    const { docs } = await nextbase.find({
      collection,
      depth: 0,
      limit: 100,
      overrideAccess: true,
    })

    if (docs) {
      return docs as T[]
    }
  } catch (err) {
    throw new Error(`Error getting docs: ${err.message}`)
  }

  throw new Error('No docs found')
}
