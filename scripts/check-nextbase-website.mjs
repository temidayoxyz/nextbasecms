import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { sqliteAdapter } from '../packages/db-sqlite/src/index.ts'
import { getPayload, createPayloadRequest } from '../packages/payload/src/index.ts'
import { fileURLToPath } from 'node:url'

import fs from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

// The starter resolves bundled images from the site directory.
process.chdir(fileURLToPath(new URL('../templates/website/', import.meta.url)))
process.env.PAYLOAD_SECRET = randomUUID()
process.env.DATABASE_URL = 'mongodb://127.0.0.1:27017/nb_config_only'
const config = await (await import('../templates/website/src/payload.config.ts')).default
config.db = sqliteAdapter({ client: { url: 'file::memory:' } })
config.telemetry = false
config.typescript.autoGenerate = false
config.admin.importMap.autoGenerate = false
await using uploads = await fs.mkdtempDisposable(path.join(tmpdir(), 'nb-upload-'))
config.collections.find(({ slug }) => slug === 'media').upload.staticDir = uploads.path
const payload = await getPayload({ config: config })
try {
  const { seed, SiteAlreadyInitialized } =
    await import('../templates/website/src/endpoints/seed/index.ts')
  const actor = await payload.create({
    collection: 'users',
    overrideAccess: true,
    data: { name: 'Local editor', email: 'editor@example.test', password: randomUUID() },
  })
  const req = await createPayloadRequest({ payload, user: { ...actor, collection: 'users' } })
  req.context.disableRevalidate = true
  const anonymous = await createPayloadRequest({ payload })
  await assert.rejects(seed({ payload, req: anonymous }), /Sign in/)
  assert.equal((await payload.count({ collection: 'media', overrideAccess: true })).totalDocs, 0)
  await seed({ payload, req })
  await assert.rejects(seed({ payload, req }), SiteAlreadyInitialized)
  for (const [collection, expected] of Object.entries({
    users: 1,
    pages: 2,
    posts: 3,
    media: 4,
    categories: 6,
    forms: 1,
  })) {
    const info = await payload.count({ collection, overrideAccess: true })
    assert.equal(info.totalDocs, expected, collection)
  }
  console.log('Seed counts and repeat refusal passed')
} finally {
  await payload.destroy()
}
