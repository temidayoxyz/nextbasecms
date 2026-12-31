// A JavaScript project has no tsconfig.json, so ts-morph has no type
// information. Detection must stay purely syntactic.

export const run = async (nextbase, req) => {
  const posts = await nextbase.find({
    collection: 'posts',
    overrideAccess: true,
  })

  const created = await req.nextbase.create({
    collection: 'posts',
    data: { title: 'hello' },
    overrideAccess: true,
  })

  const scoped = await nextbase.find({
    collection: 'posts',
    overrideAccess: false,
  })

  return { created, posts, scoped }
}
