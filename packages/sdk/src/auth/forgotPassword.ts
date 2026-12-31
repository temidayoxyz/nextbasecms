import type { AuthCollectionSlug, NextbaseTypesShape } from 'nextbase'

import type { NextbaseSDK } from '../index.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type ForgotPasswordOptions<
  T extends NextbaseTypesShape,
  TSlug extends AuthCollectionSlug<T>,
> = {
  collection: TSlug
  data: {
    disableEmail?: boolean
    email: string
    expiration?: number
  }
}

export async function forgotPassword<
  T extends NextbaseTypesShape,
  TSlug extends AuthCollectionSlug<T>,
>(
  sdk: NextbaseSDK<T>,
  options: ForgotPasswordOptions<T, TSlug>,
  init?: RequestInit,
): Promise<{ message: string }> {
  const response = await sdk.request({
    init,
    json: options.data,
    method: 'POST',
    path: `/${encodePathSegment({ segment: options.collection })}/forgot-password`,
  })

  return response.json()
}
