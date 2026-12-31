import type { MongooseAdapter } from '@nextbasecms/db-mongodb'
import type { Config, Field } from 'nextbase'

import { mongooseAdapter } from '@nextbasecms/db-mongodb'
import { transform } from '@nextbasecms/db-mongodb/internal'
import { buildConfig, buildVersionCollectionFields, getNextbase } from 'nextbase'
import { expect } from 'vitest'

import { test } from '../__helpers/memory/vitest.js'

const versionReads = 10_000

// When flattened version fields were cached in a Map, these reads retained about 31 MiB.
// With the WeakMap they retain under 1 MiB. This limit allows runtime variance.
const maximumHeapIncrease = 10 * 1024 * 1024

test('should not retain memory across MongoDB version reads', async ({ measureMemoryUsage }) => {
  const config = await buildConfig(createVersionedPostsConfig())
  const nextbase = await getNextbase({ config, disableDBConnect: true })
  const adapter = nextbase.db as unknown as MongooseAdapter
  const collectionConfig = nextbase.collections.posts.config

  const { memoryUsage } = await measureMemoryUsage({
    run: () => {
      for (let i = 0; i < versionReads; i++) {
        // Same as findVersions, queryDrafts and createVersion: version fields are built fresh for every read
        transform({
          adapter,
          data: { _id: `version-${i}`, parent: 'post', version: { field_0: 'value' } },
          fields: buildVersionCollectionFields(nextbase.config, collectionConfig),
          operation: 'read',
        })
      }
    },
  })

  await nextbase.destroy()

  expect(memoryUsage.heapUsed).toBeLessThan(maximumHeapIncrease)
})

const createVersionedPostsConfig = (): Config => ({
  collections: [
    {
      slug: 'posts',
      fields: Array.from({ length: 100 }, (_, index): Field => ({
        name: `field_${index}`,
        type: 'text',
      })),
      versions: {
        drafts: true,
      },
    },
  ],
  db: mongooseAdapter({ url: false }),
  logger: {
    options: {
      level: 'error',
    },
  },
  secret: 'mongodb-version-memory-test',
  telemetry: false,
  typescript: {
    autoGenerate: false,
  },
})
