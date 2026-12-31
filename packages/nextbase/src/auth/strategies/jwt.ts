import { decodeJwt } from 'jose/jwt/decode'
import { jwtVerify } from 'jose/jwt/verify'

import type { Nextbase, NextbaseRequest, Where } from '../../types/index.js'
import type { AuthStrategyFunction, AuthStrategyResult } from '../index.js'

import { extractJWT } from '../extractJWT.js'
import { JWT_AUTH_VERSION } from '../jwtAuth.js'

type DecodedJWTNextbase = Record<string, unknown>

type JWTAuthenticationReference = {
  collection: string
  id: number | string
  sid?: string
}

const getJWTAuthenticationReference = (
  token: DecodedJWTNextbase,
): JWTAuthenticationReference | null => {
  const { id, collection, sid } = token

  if (
    typeof collection !== 'string' ||
    (typeof id !== 'number' && typeof id !== 'string') ||
    (typeof sid !== 'undefined' && typeof sid !== 'string')
  ) {
    return null
  }

  return {
    id,
    collection,
    ...(sid ? { sid } : {}),
  }
}

/**
 * Verifies a token against every secret in the keyring (active first), so tokens
 * signed under a previous secret still validate during a bounded rotation.
 * Throws if no key verifies.
 */
async function verifyWithKeyring({ nextbase, token }: { nextbase: Nextbase; token: string }) {
  let lastError: unknown
  for (const key of nextbase.encryptionKeyring.all) {
    try {
      return await jwtVerify<DecodedJWTNextbase>(token, new TextEncoder().encode(key.legacyKey))
    } catch (error) {
      lastError = error
    }
  }
  throw lastError
}

async function autoLogin({
  fallbackLocale,
  isGraphQL,
  locale,
  nextbase,
  req,
  strategyName = 'local-jwt',
}: {
  fallbackLocale?: NextbaseRequest['fallbackLocale']
  isGraphQL: boolean
  locale?: NextbaseRequest['locale']
  nextbase: Nextbase
  req?: NextbaseRequest
  strategyName?: string
}): Promise<{
  user: AuthStrategyResult['user']
}> {
  if (
    typeof nextbase?.config?.admin?.autoLogin !== 'object' ||
    nextbase.config.admin?.autoLogin.prefillOnly ||
    !nextbase?.config?.admin?.autoLogin ||
    (!nextbase.config.admin?.autoLogin.email && !nextbase.config.admin?.autoLogin.username)
  ) {
    return { user: null }
  }

  const collection = nextbase.collections[nextbase.config.admin.user]

  const where: Where = {
    or: [],
  }
  if (nextbase.config.admin?.autoLogin.email) {
    where.or?.push({
      email: {
        equals: nextbase.config.admin?.autoLogin.email,
      },
    })
  } else if (nextbase.config.admin?.autoLogin.username) {
    where.or?.push({
      username: {
        equals: nextbase.config.admin?.autoLogin.username,
      },
    })
  }

  const user = (await nextbase.findOne({
    collection: collection!.config.slug,
    depth: isGraphQL ? 0 : collection!.config.auth.depth,
    fallbackLocale,
    locale,
    overrideAccess: true,
    req,
    where,
  })) as AuthStrategyResult['user']

  if (!user) {
    return { user: null }
  }
  user.collection = collection!.config.slug
  user._strategy = strategyName

  return {
    user,
  }
}

/**
 * Authentication strategy function for JWT tokens
 */
export const JWTAuthentication: AuthStrategyFunction = async ({
  headers,
  isGraphQL = false,
  nextbase,
  req,
  strategyName = 'local-jwt',
}) => {
  const requestFallbackLocale = req?.fallbackLocale
  const requestLocale = req?.locale
  const requestDepth = req?.query?.depth

  try {
    const token = extractJWT({ headers, nextbase, req })

    if (!token) {
      if (headers.get('DisableAutologin') !== 'true') {
        return await autoLogin({
          fallbackLocale: requestFallbackLocale,
          isGraphQL,
          locale: requestLocale,
          nextbase,
          req,
          strategyName,
        })
      }
      return { user: null }
    }

    // Verify against every keyring secret so tokens signed under a previous
    // secret still validate during a bounded rotation. New tokens are always
    // signed with the active secret.
    const { protectedHeader } = await verifyWithKeyring({ nextbase, token })
    const decodedNextbase = decodeJwt(token)

    if (protectedHeader.authVersion !== JWT_AUTH_VERSION) {
      throw new Error('Invalid JWT protected header')
    }

    const authenticationReference = getJWTAuthenticationReference(decodedNextbase)

    if (!authenticationReference) {
      throw new Error('Invalid JWT authentication reference')
    }

    const collection = Object.prototype.hasOwnProperty.call(
      nextbase.collections,
      authenticationReference.collection,
    )
      ? nextbase.collections[authenticationReference.collection]
      : undefined

    if (!collection?.config.auth || collection.config.auth.disableLocalStrategy) {
      throw new Error('JWT authentication requires an auth-enabled local collection')
    }

    const user = (await nextbase.findByID({
      id: authenticationReference.id,
      collection: authenticationReference.collection,
      depth: isGraphQL ? 0 : collection.config.auth.depth,
      fallbackLocale: requestFallbackLocale,
      locale: requestLocale,
      overrideAccess: true,
      req,
    })) as AuthStrategyResult['user']

    if (user && (!collection.config.auth.verify || user._verified)) {
      if (collection.config.auth.useSessions) {
        const existingSession = (user.sessions || []).find(
          ({ id }) => id === authenticationReference.sid,
        )

        if (!existingSession || !authenticationReference.sid) {
          return {
            user: null,
          }
        }

        user._sid = authenticationReference.sid
      }

      user.collection = collection.config.slug
      user._strategy = strategyName
      return {
        user,
      }
    } else {
      if (headers.get('DisableAutologin') !== 'true') {
        return await autoLogin({
          fallbackLocale: requestFallbackLocale,
          isGraphQL,
          locale: requestLocale,
          nextbase,
          req,
          strategyName,
        })
      }
      return { user: null }
    }
  } catch (ignore) {
    if (headers.get('DisableAutologin') !== 'true') {
      return await autoLogin({
        fallbackLocale: requestFallbackLocale,
        isGraphQL,
        locale: requestLocale,
        nextbase,
        req,
        strategyName,
      })
    }
    return { user: null }
  } finally {
    if (req) {
      req.fallbackLocale = requestFallbackLocale!
      req.locale = requestLocale!

      if (req.query) {
        req.query.depth = requestDepth
      }
    }
  }
}
