import config from '@nextbase-config'
import { getNextbase } from 'nextbase'

import type { Header } from '../../../../nextbase-types.js'

export async function getHeader(): Promise<Header> {
  const nextbase = await getNextbase({ config })

  try {
    const header = await nextbase.findGlobal({
      slug: 'header',
      overrideAccess: true,
    })

    return header
  } catch (err) {
    console.error(err)
  }

  throw new Error('Error getting header.')
}
