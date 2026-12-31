import { lexicalEditor } from '@nextbasecms/richtext-lexical'
import { fileURLToPath } from 'node:url'
import path from 'path'

import { mediaSharpTransformer } from '../__helpers/shared/mediaSharpTransformer.js'
import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { devUser } from '../credentials.js'
import { MediaCollection, mediaSlug } from './collections/Media/index.js'
import { PostsCollection, postsSlug } from './collections/Posts/index.js'
import { MenuGlobal } from './globals/Menu/index.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfigWithDefaults({
  suite: '_community',
  config: {
    // ...extend config here
    admin: {
      custom: { publishingWorkspace: true },
      importMap: {
        baseDir: path.resolve(dirname),
      },
    },
    collections: [PostsCollection, MediaCollection],
    editor: lexicalEditor({}),
    globals: [
      // ...add more globals here
      MenuGlobal,
    ],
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
        title: 'Welcome to Nextbase CMS',
        _status: 'published',
      },
      overrideAccess: true,
    })
  },
})
