import { stubAdapter } from '@/db-stub.js'
import { buildConfig } from 'nextbase'

export default buildConfig({
  db: stubAdapter,
  secret: 'eval-fixture',
  collections: [
    {
      slug: 'users',
      auth: true,
      fields: [
        {
          name: 'role',
          type: 'text',
        },
      ],
      versions: false,
    },
  ],
})
