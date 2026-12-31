import config from '@nextbase-config'
import { getNextbase } from 'nextbase'

import type { Footer } from '../../../../nextbase-types.js'

export async function getFooter(): Promise<Footer> {
  const nextbase = await getNextbase({ config })

  try {
    const footer = await nextbase.findGlobal({
      slug: 'footer',
      overrideAccess: true,
    })

    return footer
  } catch (err) {
    console.error(err)
  }

  throw new Error('Error getting footer.')
}
