import type { NextbaseHandler } from '../../config/types.js'

import { getRequestCollection } from '../../utilities/getRequestEntity.js'
import { headersWithCors } from '../../utilities/headersWithCors.js'
import { httpStatus } from '../../utilities/httpStatus.js'
import { generateNextbaseCookie } from '../cookies.js'
import { refreshOperation } from '../operations/refresh.js'

export const refreshHandler: NextbaseHandler = async (req) => {
  const collection = getRequestCollection(req)
  const { t } = req

  const headers = headersWithCors({
    headers: new Headers(),
    req,
  })

  const result = await refreshOperation({
    collection,
    refreshToken: typeof req.data?.refreshToken === 'string' ? req.data.refreshToken : undefined,
    req,
  })

  const { refreshedToken, refreshToken: _refreshToken, ...resultWithoutToken } = result

  if (result.setCookie) {
    const cookie = generateNextbaseCookie({
      collectionAuthConfig: collection.config.auth,
      cookiePrefix: req.nextbase.config.cookiePrefix,
      token: refreshedToken,
    })

    headers.set('Set-Cookie', cookie)
  }

  const responseResult = collection.config.auth.removeTokenFromResponses
    ? resultWithoutToken
    : result

  return Response.json(
    {
      message: t('authentication:tokenRefreshSuccessful'),
      ...responseResult,
    },
    {
      headers,
      status: httpStatus.OK,
    },
  )
}
