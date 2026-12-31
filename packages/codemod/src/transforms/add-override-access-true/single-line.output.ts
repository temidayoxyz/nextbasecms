// A single-line object should stay on one line rather than being split open.
const posts = await nextbase.find({ collection: 'posts', overrideAccess: true })

// Trailing comma on one line.
const one = await nextbase.findByID({ id, collection: 'posts', overrideAccess: true, })

// An empty argument object.
const all = await nextbase.find({ overrideAccess: true })
