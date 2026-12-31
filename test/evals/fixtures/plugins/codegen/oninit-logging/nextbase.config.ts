import type { Plugin } from 'nextbase'

import { stubAdapter } from '@/db-stub.js'
import { buildConfig } from 'nextbase'

// TODO: implement this plugin so that it extends the config's onInit
// to log "Plugin initialized" via nextbase.logger.info after any
// existing onInit has run
export const withInitLogging: Plugin = (incomingConfig) => {
  return incomingConfig
}

export default buildConfig({
  db: stubAdapter,
  secret: 'eval-fixture',
  collections: [
    {
      slug: 'posts',
      fields: [{ name: 'title', type: 'text', required: true }],
      versions: false,
    },
  ],
  plugins: [withInitLogging],
})
