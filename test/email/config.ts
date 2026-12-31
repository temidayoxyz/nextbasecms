import { nodemailerAdapter } from '@nextbasecms/email-nodemailer'
import path from 'path'
import { getFileByPath } from 'nextbase'
import { fileURLToPath } from 'url'

import { mediaSharpTransformer } from '../__helpers/shared/mediaSharpTransformer.js'
import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { devUser } from '../credentials.js'
import { MediaCollection, mediaSlug } from './collections/Media/index.js'
import { PostsCollection, postsSlug } from './collections/Posts/index.js'
import { MenuGlobal } from './globals/Menu/index.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfigWithDefaults({
  suite: 'email',
  config: {
    admin: {
      importMap: {
        baseDir: path.resolve(dirname),
      },
    },
    collections: [PostsCollection, MediaCollection],
    email: nodemailerAdapter(),
    globals: [MenuGlobal],
    typescript: {
      outputFile: path.resolve(dirname, 'nextbase-types.ts'),
    },
    upload: {
      transformers: [mediaSharpTransformer({ mediaSlug })],
    },
  },
  seed: async (nextbase) => {
    await nextbase.create({
      collection: 'users',
      data: {
        email: devUser.email,
        password: devUser.password,
      },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: postsSlug,
      data: {
        text: 'example post',
      },
      overrideAccess: true,
    })

    const email = await nextbase.sendEmail({
      subject: 'This was sent on init',
      to: 'test@example.com',
    })

    // Create image
    const imageFilePath = path.resolve(dirname, '../uploads/image.png')
    const imageFile = await getFileByPath(imageFilePath)

    await nextbase.create({
      collection: 'media',
      data: {},
      file: imageFile,
      overrideAccess: true,
    })
  },
})
