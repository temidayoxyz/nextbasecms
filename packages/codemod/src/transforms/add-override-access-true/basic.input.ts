import type { Config } from 'nextbase'

// nextbase.find() relying on the Nextbase 3 default
const posts = await nextbase.find({
  collection: 'posts',
})

// nextbase.findByID() relying on the default
const post = await nextbase.findByID({
  id: 1,
  collection: 'posts',
})

// Reached through req.nextbase
const created = await req.nextbase.create({
  collection: 'posts',
  data: { title: 'hello' },
})

// A global operation
const menu = await nextbase.findGlobal({
  slug: 'menu',
})

// Already explicit — must not change
const scoped = await nextbase.find({
  collection: 'posts',
  overrideAccess: false,
})

// Jobs Local API operations also relied on the Nextbase 3 default
await nextbase.jobs.queue({ input: {}, task: 'sync' })
await req.nextbase.jobs.run({ silent: true })
await nextbase.jobs.run()
await nextbase.jobs.queue({ input: {}, task: 'sync' } as never)
