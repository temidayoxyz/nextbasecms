/**
 * Test script to verify MongoDB connection, replica set, and transaction functionality
 *
 * Usage:
 *   pnpm tsx test/__helpers/shared/db/mongodb/run-test-connection.ts
 */

import { testConnection } from './test-connection.js'

await testConnection(
  process.env.MONGODB_URL ||
    'mongodb://nextbase:nextbase@localhost:27018/nextbase?authSource=admin&directConnection=true&replicaSet=rs0',
)
