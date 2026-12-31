import { renderPlaygroundPage } from 'graphql-playground-html'
import { createNextbaseRequestFromWebRequest, type SanitizedConfig } from 'nextbase'
import { formatAdminURL } from 'nextbase/shared'

export const GET = (config: Promise<SanitizedConfig>) => async (request: Request) => {
  const req = await createNextbaseRequestFromWebRequest({
    config,
    request,
  })

  if (
    (!req.nextbase.config.graphQL.disable &&
      !req.nextbase.config.graphQL.disablePlaygroundInProduction &&
      process.env.NODE_ENV === 'production') ||
    process.env.NODE_ENV !== 'production'
  ) {
    const endpoint = formatAdminURL({
      apiRoute: req.nextbase.config.routes.api,
      path: req.nextbase.config.routes.graphQL as `/${string}`,
    })
    return new Response(
      renderPlaygroundPage({
        endpoint,
        settings: {
          'request.credentials': 'include',
        },
      }),
      {
        headers: {
          'Content-Type': 'text/html',
        },
        status: 200,
      },
    )
  } else {
    return new Response('Route Not Found', { status: 404 })
  }
}
