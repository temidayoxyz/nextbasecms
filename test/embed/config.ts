import { lexicalEditor } from '@nextbasecms/richtext-lexical'
import { fileURLToPath } from 'node:url'
import path from 'path'

import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { devUser } from '../credentials.js'
import { cookiePrefix } from './shared.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfigWithDefaults({
  suite: 'embed',
  config: {
    admin: {
      importMap: {
        baseDir: path.resolve(dirname),
      },
    },
    cookiePrefix,
    editor: lexicalEditor({}),
    serverURL: `http://localhost:${process.env.PORT || 3000}`,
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
  },
})
