import type { AuthCollectionSlug, NextbaseTypesShape } from 'nextbase'

import type { NextbaseSDK } from '../index.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type VerifyEmailOptions<T extends NextbaseTypesShape, TSlug extends AuthCollectionSlug<T>> = {
  collection: TSlug
  token: string
}

export async function verifyEmail<T extends NextbaseTypesShape, TSlug extends AuthCollectionSlug<T>>(
  sdk: NextbaseSDK<T>,
  options: VerifyEmailOptions<T, TSlug>,
  init?: RequestInit,
): Promise<{ message: string }> {
  const response = await sdk.request({
    init,
    method: 'POST',
    path: `/${encodePathSegment({ segment: options.collection })}/verify/${encodePathSegment({ segment: options.token })}`,
  })

  return response.json()
}
