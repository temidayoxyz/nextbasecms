import type { AuthCollectionSlug, NextbaseTypesShape } from 'nextbase'

import type { NextbaseSDK } from '../index.js'
import type { DataFromAuthSlug } from '../types.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type RefreshOptions<T extends NextbaseTypesShape, TSlug extends AuthCollectionSlug<T>> = {
  collection: TSlug
}

export type RefreshResult<T extends NextbaseTypesShape, TSlug extends AuthCollectionSlug<T>> = {
  exp: number
  refreshedToken: string
  setCookie?: boolean
  user: { _strategy?: string } & DataFromAuthSlug<T, TSlug>
}

export async function refreshToken<
  T extends NextbaseTypesShape,
  TSlug extends AuthCollectionSlug<T>,
>(
  sdk: NextbaseSDK<T>,
  options: RefreshOptions<T, TSlug>,
  init?: RequestInit,
): Promise<RefreshResult<T, TSlug>> {
  const response = await sdk.request({
    init,
    method: 'POST',
    path: `/${encodePathSegment({ segment: options.collection })}/refresh-token`,
  })

  return response.json()
}
