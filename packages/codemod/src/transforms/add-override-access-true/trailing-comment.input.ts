// A trailing comment after the last property previously caused a double comma.
const doc = await nextbase.findByID({
  id: first.id,
  collection,
  // omitting req for isolation
})

const posts = await nextbase.find({
  collection: 'posts',
  // no req on purpose
})
