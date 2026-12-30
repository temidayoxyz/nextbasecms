export function documentPath({
  collection,
  slug,
}: {
  collection: 'pages' | 'posts'
  slug: unknown
}): null | string {
  if (typeof slug !== 'string' || !slug.trim() || slug === '.' || slug === '..') return null
  if (collection === 'pages' && slug === 'home') return '/'
  return `${collection === 'posts' ? '/posts' : ''}/${encodeURIComponent(slug)}`
}

export function publishedPaths({
  collection,
  docs,
}: {
  collection: 'pages' | 'posts'
  docs: ({ _status?: string | null; slug?: unknown } | undefined | null)[]
}) {
  const paths = new Set<string>()
  for (const doc of docs) {
    if (doc?._status !== 'published') continue
    const path = documentPath({ collection, slug: doc.slug })
    if (path) paths.add(path)
  }
  return paths
}
