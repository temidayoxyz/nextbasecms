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
