import type { AuthCollectionSlug, NextbaseTypesShape } from 'nextbase'

import type { NextbaseSDK } from '../index.js'
import type { DataFromAuthSlug } from '../types.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type ResetPasswordOptions<
  T extends NextbaseTypesShape,
  TSlug extends AuthCollectionSlug<T>,
> = {
  collection: TSlug
  data: {
    password: string
    token: string
  }
}

export type ResetPasswordResult<
  T extends NextbaseTypesShape,
  TSlug extends AuthCollectionSlug<T>,
> = {
  token?: string
  user: DataFromAuthSlug<T, TSlug>
}

export async function resetPassword<
  T extends NextbaseTypesShape,
  TSlug extends AuthCollectionSlug<T>,
>(
  sdk: NextbaseSDK<T>,
  options: ResetPasswordOptions<T, TSlug>,
  init?: RequestInit,
): Promise<ResetPasswordResult<T, TSlug>> {
  const response = await sdk.request({
    init,
    json: options.data,
    method: 'POST',
    path: `/${encodePathSegment({ segment: options.collection })}/reset-password`,
  })

  return response.json()
}
