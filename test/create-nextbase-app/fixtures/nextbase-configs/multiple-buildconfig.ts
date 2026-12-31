import { mongooseAdapter } from '@nextbasecms/db-mongodb'
import { buildConfig } from 'nextbase'

// This is a helper config (not the main one)
const helperConfig = buildConfig({
  collections: [],
})

export default buildConfig({
  collections: [],
  db: mongooseAdapter({ url: process.env.DATABASE_URL || '' }),
})
