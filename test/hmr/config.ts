import { fileURLToPath } from 'node:url'
import path from 'path'

import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { configMarker } from './configMarker.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfigWithDefaults({
  config: {
    admin: {
      importMap: {
        baseDir: path.resolve(dirname),
      },
    },
    custom: {
      configMarker,
    },
    endpoints: [
      {
        handler: (req) =>
          Response.json({
            afterHotReloadConfigMarker: req.nextbase.config.custom.afterHotReloadConfigMarker,
            configMarker: req.nextbase.config.custom.configMarker,
          }),
        method: 'get',
        path: '/config-marker',
      },
    ],
    hooks: {
      afterHotReload: [
        ({ nextbase }) => {
          nextbase.config.custom.afterHotReloadConfigMarker = nextbase.config.custom.configMarker
        },
      ],
    },
    typescript: {
      outputFile: path.resolve(dirname, 'nextbase-types.ts'),
    },
  },
  suite: 'hmr',
})
