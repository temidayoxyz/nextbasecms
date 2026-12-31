import type { NextbaseHandler } from '../../config/types.js'

import { getRequestCollection } from '../../utilities/getRequestEntity.js'
import { headersWithCors } from '../../utilities/headersWithCors.js'
import { httpStatus } from '../../utilities/httpStatus.js'
import { generateExpiredNextbaseCookie } from '../cookies.js'
import { logoutOperation } from '../operations/logout.js'

export const logoutHandler: NextbaseHandler = async (req) => {
  const collection = getRequestCollection(req)
  const { searchParams, t } = req

  const result = await logoutOperation({
    allSessions: searchParams.get('allSessions') === 'true',
    collection,
    req,
  })

  const headers = headersWithCors({
    headers: new Headers(),
    req,
  })

  if (!result) {
    return Response.json(
      {
        message: t('error:logoutFailed'),
      },
      {
        headers,
        status: httpStatus.BAD_REQUEST,
      },
    )
  }

  const expiredCookie = generateExpiredNextbaseCookie({
    collectionAuthConfig: collection.config.auth,
    config: req.nextbase.config,
    cookiePrefix: req.nextbase.config.cookiePrefix,
  })

  headers.set('Set-Cookie', expiredCookie)

  return Response.json(
    {
      message: t('authentication:logoutSuccessful'),
    },
    {
      headers,
      status: httpStatus.OK,
    },
  )
}
