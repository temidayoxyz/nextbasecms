import type { NextbaseRequest } from 'nextbase'

/**
 * Encrypts data for the client to hold, so it doesn't need to be stored. `type` keeps one kind
 * from being used as another, e.g. a client ID as an authorization code.
 */
export const seal = ({
  type,
  data,
  expiresInSeconds,
  req,
}: {
  data: object
  expiresInSeconds?: number
  req: NextbaseRequest
  type: string
}): string =>
  req.nextbase.encrypt(
    JSON.stringify({
      ...data,
      type,
      exp: expiresInSeconds && Date.now() + expiresInSeconds * 1000,
    }),
  )

export const unseal = <T>({
  type,
  req,
  value,
}: {
  req: NextbaseRequest
  type: string
  value: null | string
}): T | undefined => {
  // Only the v1 format is authenticated. Older formats decrypt anything without an error.
  if (!value?.startsWith('v1:')) {
    return undefined
  }

  try {
    const data = JSON.parse(req.nextbase.decrypt(value, { secret: req.nextbase.config.secret }))
    return data.type === type && (!data.exp || data.exp > Date.now()) ? data : undefined
  } catch {
    return undefined
  }
}
