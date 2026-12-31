import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { sqliteAdapter } from '../packages/db-sqlite/src/index.ts'
import { getNextbase, createNextbaseRequest } from '../packages/nextbase/src/index.ts'
import { fileURLToPath } from 'node:url'

import fs from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

// The starter resolves bundled images from the site directory.
process.chdir(fileURLToPath(new URL('../templates/website/', import.meta.url)))
process.env.NEXTBASE_SECRET = randomUUID()
process.env.DATABASE_URL = 'mongodb://127.0.0.1:27017/nb_config_only'
const config = await (await import('../templates/website/src/nextbase.config.ts')).default
const port = process.env.NEXTBASE_TEST_PG_PORT
config.db = port
  ? (await import('../packages/db-postgres/src/index.ts')).postgresAdapter({
      pool: {
        host: '127.0.0.1',
        port: Number(port),
        database: 'nextbase_test',
        user: 'postgres',
        password: process.env.NEXTBASE_TEST_PG_PASSWORD,
      },
    })
  : sqliteAdapter({ client: { url: 'file::memory:' } })
config.telemetry = false
config.typescript.autoGenerate = false
config.admin.importMap.autoGenerate = false
await using uploads = await fs.mkdtempDisposable(path.join(tmpdir(), 'nb-upload-'))
config.collections.find(({ slug }) => slug === 'media').upload.staticDir = uploads.path
const nextbase = await getNextbase({ config })
try {
  const { sendTelemetryEvent } =
    await import('../packages/nextbase/src/utilities/telemetry/index.ts')
  const originalFetch = globalThis.fetch
  const originalEnv = process.env
  const calls = []
  try {
    process.env = { ...originalEnv }
    for (const key of [
      'NEXTBASE_TELEMETRY_ENDPOINT',
      'NEXTBASE_TELEMETRY_DISABLED',
      'NEXTBASE_TELEMETRY_DEBUG',
    ])
      delete process.env[key]
    globalThis.fetch = async (url, init) => {
      calls.push([String(url), init.redirect])
      return new Response(null, { status: 204 })
    }
    const report = () => sendTelemetryEvent({ nextbase, event: { type: 'verification' } })
    nextbase.config.telemetry = true
    await report()
    assert.equal(calls.length, 0, 'no default reporting destination')
    process.env.NEXTBASE_TELEMETRY_ENDPOINT = 'http://collector.example.test/events'
    await report()
    assert.equal(calls.length, 0)
    process.env.NEXTBASE_TELEMETRY_ENDPOINT = 'https://collector.example.test/events'
    await report()
    assert.deepEqual(calls, [['https://collector.example.test/events', 'error']])
    process.env.NEXTBASE_TELEMETRY_DISABLED = '1'
    await report()
    delete process.env.NEXTBASE_TELEMETRY_DISABLED
    process.env.NEXTBASE_TELEMETRY_DISABLED = 'true'
    await report()
    assert.equal(calls.length, 1)
    console.log('Telemetry destination and opt-out checks passed')
  } finally {
    nextbase.config.telemetry = false
    process.env = originalEnv
    globalThis.fetch = originalFetch
  }
  const { seed, SiteAlreadyInitialized } =
    await import('../templates/website/src/endpoints/seed/index.ts')
  const actor = await nextbase.create({
    collection: 'users',
    overrideAccess: true,
    data: { name: 'Local editor', email: 'editor@example.test', password: randomUUID() },
  })
  const req = await createNextbaseRequest({ nextbase, user: { ...actor, collection: 'users' } })
  req.context.disableRevalidate = true
  const anonymous = await createNextbaseRequest({ nextbase })
  await assert.rejects(seed({ nextbase, req: anonymous }), /Sign in/)
  assert.equal((await nextbase.count({ collection: 'media', overrideAccess: true })).totalDocs, 0)
  await seed({ nextbase, req })
  await assert.rejects(seed({ nextbase, req }), SiteAlreadyInitialized)
  for (const [collection, expected] of Object.entries({
    users: 1,
    pages: 2,
    posts: 3,
    media: 4,
    categories: 6,
    forms: 1,
  })) {
    const info = await nextbase.count({ collection, overrideAccess: true })
    assert.equal(info.totalDocs, expected, collection)
  }
  console.log('Seed counts and repeat refusal passed')
  const editor = {
    req,
    user: req.user,
    overrideAccess: false,
    context: { disableRevalidate: true },
  }
  const visitor = { req: anonymous, overrideAccess: false }
  const library = await nextbase.find({ ...visitor, collection: 'media', depth: 0 })
  const image = library.docs.find((doc) => doc.mimeType.startsWith('image/'))
  assert.ok(image?.filename)
  const original = path.join(uploads.path, image.filename)
  assert.equal((await fs.stat(original)).size, image.filesize)
  const media = { collection: 'media', id: image.id }
  await assert.rejects(
    nextbase.update({ ...visitor, ...media, data: { alt: 'Unapproved' } }),
    (error) => error.status === 403,
  )
  await assert.rejects(nextbase.delete({ ...visitor, ...media }), (error) => error.status === 403)
  const alt = 'Updated caption for the library check'
  await nextbase.update({ ...editor, ...media, data: { alt } })
  const changedMedia = await nextbase.findByID({ ...visitor, ...media })
  assert.equal(changedMedia.alt, alt)
  assert.equal(changedMedia.filename, image.filename)
  assert.equal((await fs.stat(original)).size, image.filesize)
  console.log('Media access, alt text and original file preservation passed')
  // A duplicate name must never overwrite an existing editor's upload.
  const before = (await fs.readdir(uploads.path)).sort()
  const upload = { collection: 'media', filePath: original, data: { alt: 'Duplicate upload' } }
  await assert.rejects(nextbase.create({ ...visitor, ...upload }), (error) => error.status === 403)
  const copy = await nextbase.create({ ...editor, ...upload })
  assert.notEqual(copy.filename, image.filename)
  assert.ok((await fs.stat(path.join(uploads.path, copy.filename))).size > 0)
  await nextbase.delete({ ...editor, collection: 'media', id: copy.id })
  assert.deepEqual((await fs.readdir(uploads.path)).sort(), before)
  assert.equal((await fs.stat(original)).size, image.filesize)
  console.log('Upload collision handling and variant cleanup passed')
  const collection = 'pages'
  const data = {
    title: 'Editorial preview',
    slug: 'editorial-preview',
    hero: { type: 'none' },
    layout: [{ blockType: 'content', columns: [] }],
    _status: 'draft',
  }
  await assert.rejects(
    nextbase.create({ ...visitor, collection, data }),
    (error) => error.status === 403,
  )
  const draft = await nextbase.create({ ...editor, collection, draft: true, data })
  assert.ok(!draft.publishedAt)
  const where = { id: { equals: draft.id } }
  const publicPage = () => nextbase.find({ ...visitor, collection, where, depth: 0 })
  assert.equal((await publicPage()).totalDocs, 0)
  const published = await nextbase.update({
    ...editor,
    collection,
    id: draft.id,
    data: { _status: 'published' },
  })
  assert.ok(published.publishedAt)
  assert.equal((await publicPage()).docs[0].title, data.title)
  const changed = await nextbase.update({
    ...editor,
    collection,
    id: draft.id,
    draft: true,
    data: { title: 'Unreleased', _status: 'draft' },
  })
  assert.equal(changed.title, 'Unreleased')
  assert.equal((await publicPage()).docs[0].title, data.title)
  const versions = await nextbase.findVersions({
    ...editor,
    collection,
    where: { parent: { equals: draft.id } },
    depth: 0,
  })
  const release = versions.docs.find(({ version }) => version._status === 'published')
  assert.ok(release)
  await nextbase.restoreVersion({ ...editor, collection, id: release.id })
  const restored = await nextbase.findByID({ ...editor, collection, id: draft.id, draft: true })
  assert.equal(restored.title, data.title)
  assert.equal(restored.publishedAt, published.publishedAt)
  console.log('Public access, draft isolation, publication and restore passed')
  const categories = await nextbase.find({
    ...visitor,
    collection: 'categories',
    limit: 2,
    sort: 'title',
  })
  const ids = categories.docs.map((doc) => doc.id).reverse()
  const post = (await nextbase.find({ ...editor, collection: 'posts', limit: 1, depth: 0 })).docs[0]
  const target = { collection: 'posts', id: post.id }
  const updateCategories = (categories) =>
    nextbase.update({
      ...editor,
      ...target,
      req: undefined,
      data: { categories },
    })
  await updateCategories(ids)
  const listed = await nextbase.findByID({ ...visitor, ...target, depth: 1 })
  assert.deepEqual(
    listed.categories.map((category) => category.id),
    ids,
  )
  const indexed = await nextbase.find({
    ...visitor,
    collection: 'search',
    depth: 0,
    where: { slug: { equals: post.slug } },
  })
  assert.equal(indexed.totalDocs, 1)
  assert.deepEqual(
    indexed.docs[0].categories.map((category) => category.categoryID),
    ids.map(String),
  )
  await updateCategories([])
  const cleared = await nextbase.findByID({
    ...visitor,
    collection: 'search',
    id: indexed.docs[0].id,
  })
  assert.deepEqual(cleared.categories, [])
  console.log('Ordered category relationships and search index removal passed')
  const subset = { collection: 'pages', where: { id: { in: [draft.id] } } }
  const batch = { ...editor, req: undefined, ...subset, data: { title: 'Selected page only' } }
  await assert.rejects(nextbase.update({ ...batch, user: null }), (error) => error.status === 403)
  const updated = await nextbase.update(batch)
  assert.deepEqual(updated.errors, [])
  assert.deepEqual(
    updated.docs.map((doc) => doc.id),
    [draft.id],
  )
  const results = await nextbase.find({
    ...visitor,
    collection: 'pages',
    sort: 'title',
    limit: 1,
    page: 1,
  })
  assert.equal(results.totalDocs, 3)
  assert.equal(results.totalPages, 3)
  assert.equal(results.hasNextPage, true)
  const nextPage = await nextbase.find({
    ...visitor,
    collection: 'pages',
    sort: 'title',
    limit: 1,
    page: 2,
  })
  assert.notEqual(results.docs[0].id, nextPage.docs[0].id)
  const removed = await nextbase.delete({ ...editor, req: undefined, ...subset })
  assert.deepEqual(removed.errors, [])
  assert.deepEqual(
    removed.docs.map((doc) => doc.id),
    [draft.id],
  )
  assert.equal((await nextbase.count({ ...visitor, collection: 'pages' })).totalDocs, 2)
  console.log('Selected bulk edits, public pagination and scoped deletion passed')
  const worker = await createNextbaseRequest({ nextbase, user: req.user })
  worker.context.disableRevalidate = true
  const scheduled = await nextbase.create({
    ...editor,
    req: worker,
    collection,
    draft: true,
    data: { ...data, slug: 'scheduled-page' },
  })
  const enqueue = ({ type, waitUntil }) =>
    nextbase.jobs.queue({
      req: worker,
      overrideAccess: false,
      input: {
        type,
        doc: { relationTo: collection, value: scheduled.id },
        user: { relationTo: 'users', value: actor.id },
      },
      task: 'schedulePublish',
      waitUntil,
    })
  const job = await enqueue({ type: 'publish', waitUntil: new Date(Date.now() - 1000) })
  const publicScheduled = () =>
    nextbase.find({ ...visitor, collection, where: { id: { equals: scheduled.id } } })
  assert.equal((await publicScheduled()).totalDocs, 0)
  const execution = await nextbase.jobs.run({ req: worker, overrideAccess: false })
  assert.equal(execution.jobStatus[job.id]?.status, 'success')
  const visible = await publicScheduled()
  assert.equal(visible.docs[0]._status, 'published')
  assert.ok(visible.docs[0].publishedAt)
  const later = await enqueue({ type: 'unpublish', waitUntil: new Date(Date.now() + 86400000) })
  const early = await nextbase.jobs.run({ req: worker, overrideAccess: false })
  assert.equal(early.jobStatus?.[later.id], undefined)
  assert.equal((await publicScheduled()).totalDocs, 1)
  const removal = await enqueue({ type: 'unpublish', waitUntil: new Date(Date.now() - 1000) })
  const final = await nextbase.jobs.run({ req: worker, overrideAccess: false })
  assert.equal(final.jobStatus[removal.id]?.status, 'success')
  assert.equal((await publicScheduled()).totalDocs, 0)
  console.log('Scheduled publication, future deferral and unpublication passed')
  const publicRead = { user: null, overrideAccess: false, depth: 1 }
  for (const slug of ['header', 'footer']) {
    const navigation = await nextbase.findGlobal({ ...publicRead, slug })
    assert.ok(navigation.navItems.length > 0)
  }
  for (const collection of ['posts', 'pages', 'search', 'redirects']) {
    const list = await nextbase.find({ ...publicRead, collection, pagination: false })
    if (collection !== 'redirects') assert.ok(list.docs.length > 0, collection)
  }
  await assert.rejects(
    nextbase.find({ ...publicRead, collection: 'users' }),
    (error) => error.status === 403,
  )
  console.log('Public content, navigation, search, redirects and private user access passed')
} finally {
  await nextbase.destroy()
}
