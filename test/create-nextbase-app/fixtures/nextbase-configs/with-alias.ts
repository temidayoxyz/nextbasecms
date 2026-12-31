import { mongooseAdapter } from '@nextbasecms/db-mongodb'
import { buildConfig as createConfig } from 'nextbase'

export default createConfig({
  collections: [],
  db: mongooseAdapter({ url: process.env.DATABASE_URL || '' }),
})
