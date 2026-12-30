import { getServerSideURL } from './getURL'

// Cache keys are visible in build artifacts. Never use connection strings here.
export const siteCacheKey = ({ resource, depth = 0 }: { resource: string; depth?: number }) => [
  getServerSideURL(),
  process.env.NEXTBASE_CACHE_NAMESPACE || 'default',
  resource,
  String(depth),
]
