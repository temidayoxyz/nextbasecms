import type { Nextbase, NextbaseRequest } from 'nextbase'

import { fileURLToPath } from 'node:url'
import path from 'path'
import { getFileByPath } from 'nextbase'

import { mediaSlug } from '../shared.js'
const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export const seed = async (nextbase: Nextbase): Promise<boolean> => {
  nextbase.logger.info('Seeding data...')
  const req = {} as NextbaseRequest

  try {
    // Create image
    const filePath = path.resolve(dirname, '../image-1.jpg')
    const file = await getFileByPath(filePath)

    const mediaDoc = await nextbase.create({
      collection: mediaSlug,
      data: {},
      file,
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'pages',
      data: {
        slug: 'test-page',
        meta: {
          description: 'This is a test meta description',
          image: mediaDoc.id,
          ogTitle: 'This is a custom og:title field',
          title: 'This is a test meta title',
        },
        title: 'Test Page',
      },
      req,
      overrideAccess: true,
    })

    return true
  } catch (err) {
    console.error(err)
    return false
  }
}
