import { initI18n } from '@nextbasecms/translations'
import * as qs from 'qs-esm'

import type { SanitizedConfig } from '../config/types.js'
import type { TypedFallbackLocale, TypedLocale } from '../index.js'
import type { NextbaseRequest } from '../types/index.js'

import { executeAuthStrategies } from '../auth/executeAuthStrategies.js'
import { getNextbase } from '../index.js'
import { sanitizeLocales } from './addLocalesToRequest.js'
import { createNextbaseRequest } from './createNextbaseRequest.js'
import { formatAdminURL } from './formatAdminURL.js'
import { getRequestLanguage } from './getRequestLanguage.js'
import { parseCookies } from './parseCookies.js'

type Args = {
  canSetHeaders?: boolean
  config: Promise<SanitizedConfig> | SanitizedConfig
  params?: {
    collection: string
  }
  nextbaseInstanceCacheKey?: string
  request: Request
  /**
   * Run the auth strategies and set `req.user`.
   *
   * @default true
   */
  shouldAuthenticate?: boolean
}

export const createNextbaseRequestFromWebRequest = async ({
  canSetHeaders,
  config: configPromise,
  params,
  nextbaseInstanceCacheKey,
  request,
  shouldAuthenticate = true,
}: Args): Promise<NextbaseRequest> => {
  const cookies = parseCookies(request.headers)
  const nextbase = await getNextbase({
    config: configPromise,
    cron: true,
    key: nextbaseInstanceCacheKey,
  })

  const { config } = nextbase
  const localization = config.localization

  const urlProperties = new URL(request.url)
  const { pathname, searchParams } = urlProperties

  const isGraphQL =
    !config.graphQL.disable &&
    pathname ===
      formatAdminURL({
        apiRoute: config.routes.api,
        path: config.routes.graphQL as `/${string}`,
      })

  const language = getRequestLanguage({
    config,
    cookies,
    headers: request.headers,
  })

  const i18n = await initI18n({
    config: config.i18n,
    context: 'api',
    language,
  })

  let locale = searchParams.get('locale')

  const { search: queryToParse } = urlProperties

  const query = queryToParse
    ? qs.parse(queryToParse, {
        allowEmptyArrays: true,
        arrayLimit: 1000,
        depth: 10,
        ignoreQueryPrefix: true,
      })
    : {}

  const fallbackFromRequest = (query.fallbackLocale ||
    searchParams.get('fallback-locale') ||
    searchParams.get('fallbackLocale')) as TypedFallbackLocale

  let fallbackLocale = fallbackFromRequest

  if (localization) {
    const locales = sanitizeLocales({
      fallbackLocale: fallbackLocale!,
      locale: locale!,
      localization,
    })

    fallbackLocale = locales.fallbackLocale!
    locale = locales.locale!
  }

  Object.assign(request, {
    hash: urlProperties.hash,
    host: urlProperties.host,
    href: urlProperties.href,
    i18n,
    origin: urlProperties.origin,
    pathname: urlProperties.pathname,
    nextbaseAPI: isGraphQL ? 'GraphQL' : 'REST',
    nextbaseUploadSizes: {},
    port: urlProperties.port,
    protocol: urlProperties.protocol,
    query,
    routeParams: params || {},
    search: urlProperties.search,
    searchParams: urlProperties.searchParams,
    transactionID: undefined,
  })

  const req = await createNextbaseRequest({
    fallbackLocale: fallbackLocale as false | TypedLocale | undefined,
    locale: locale ?? undefined,
    nextbase,
    req: request,
  })

  Object.assign(req, {
    fallbackLocale,
    locale,
  })

  return shouldAuthenticate ? authenticateRequest({ canSetHeaders, req }) : req
}

/** Runs the auth strategies and sets `req.user` and `req.responseHeaders`. */
export const authenticateRequest = async ({
  canSetHeaders,
  req,
}: {
  canSetHeaders?: boolean
  req: NextbaseRequest
}): Promise<NextbaseRequest> => {
  const { responseHeaders, user } = await executeAuthStrategies({
    canSetHeaders,
    headers: req.headers,
    isGraphQL: req.nextbaseAPI === 'GraphQL',
    nextbase: req.nextbase,
    req,
  })

  req.user = user

  if (responseHeaders) {
    req.responseHeaders = responseHeaders
  }

  return req
}
