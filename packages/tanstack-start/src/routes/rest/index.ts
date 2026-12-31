import type { SanitizedConfig } from 'nextbase'

import '../../utilities/devConfigReload.server.js'

type ApiRouteHandler = (ctx: { request: Request }) => Promise<Response>

/**
 * Builds the method handlers for the Nextbase REST/GraphQL catch-all
 * (`/_nextbase/api/$`). The app supplies `getConfig` (an `@nextbase-config`
 * import) since the package cannot resolve the consumer's config.
 *
 * Imported from `@nextbasecms/tanstack-start/routes` so API routes do not load
 * the admin rendering graph from the shared server entrypoint.
 *
 * Spread the result into a literal `server.handlers` key so TanStack Start's
 * client compiler can statically see — and prune — the server-only route:
 *
 * ```ts
 * import { nextbaseApiHandlers } from '@nextbasecms/tanstack-start/routes'
 *
 * export const Route = createFileRoute('/_nextbase/api/$')({
 *   server: {
 *     handlers: nextbaseApiHandlers({ getConfig: async () => (await import('@nextbase-config')).default }),
 *   },
 * })
 * ```
 *
 * The compiler only strips a literal `server:` key from a route-options object
 * expression; wrapping the whole options object in a factory call hides the
 * key, leaking the config graph into the client bundle.
 */
export function nextbaseApiHandlers({
  getConfig,
}: {
  getConfig: () => Promise<SanitizedConfig>
}): Record<'DELETE' | 'GET' | 'OPTIONS' | 'PATCH' | 'POST' | 'PUT', ApiRouteHandler> {
  const handler: ApiRouteHandler = async ({ request }) => {
    const { handleAPIRoute } = await import('./handler.server.js')
    return handleAPIRoute({ config: await getConfig(), request })
  }

  return {
    DELETE: handler,
    GET: handler,
    OPTIONS: handler,
    PATCH: handler,
    POST: handler,
    PUT: handler,
  }
}
