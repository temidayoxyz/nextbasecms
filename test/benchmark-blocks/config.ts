import { lexicalEditor } from '@nextbasecms/richtext-lexical'
import { fileURLToPath } from 'node:url'
import path from 'path'

import { mediaSharpTransformer } from '../__helpers/shared/mediaSharpTransformer.js'
import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { devUser } from '../credentials.js'
import { generateBlockFields, generateBlocks } from './blocks/blocks.js'
import { MediaCollection, mediaSlug } from './collections/Media/index.js'
import { PostsCollection, postsSlug } from './collections/Posts/index.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const USE_BLOCK_REFERENCES = true

export default buildConfigWithDefaults({
  config: {
    admin: {
      importMap: {
        baseDir: path.resolve(dirname),
      },
    },
    collections: [
      PostsCollection,
      {
        slug: 'pages',
        access: {
          create: () => true,
          read: () => true,
        },
        fields: generateBlockFields(40, 30 * 20, USE_BLOCK_REFERENCES),
        versions: false,
      },
      MediaCollection,
    ],
    editor: lexicalEditor({}),
    upload: {
      transformers: [mediaSharpTransformer({ mediaSlug })],
    },
    // @ts-expect-error -- The benchmark intentionally produces more block types than generated types include.
    blocks: USE_BLOCK_REFERENCES ? generateBlocks(30 * 20, false) : undefined,
    typescript: {
      outputFile: path.resolve(dirname, 'nextbase-types.ts'),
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
        title: 'example post',
      },
      overrideAccess: true,
    })
  },
  suite: 'benchmark-blocks',
})
