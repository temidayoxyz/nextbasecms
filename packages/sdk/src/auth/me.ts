import type { AuthCollectionSlug, NextbaseTypesShape } from 'nextbase'

import type { NextbaseSDK } from '../index.js'
import type { DataFromAuthSlug } from '../types.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type MeOptions<T extends NextbaseTypesShape, TSlug extends AuthCollectionSlug<T>> = {
  collection: TSlug
}

export type MeResult<T extends NextbaseTypesShape, TSlug extends AuthCollectionSlug<T>> = {
  collection?: TSlug
  exp?: number
  message: string
  token?: string
  user: { _strategy?: string } & DataFromAuthSlug<T, TSlug>
}

export async function me<T extends NextbaseTypesShape, TSlug extends AuthCollectionSlug<T>>(
  sdk: NextbaseSDK<T>,
  options: MeOptions<T, TSlug>,
  init?: RequestInit,
): Promise<MeResult<T, TSlug>> {
  const response = await sdk.request({
    init,
    method: 'GET',
    path: `/${encodePathSegment({ segment: options.collection })}/me`,
  })

  return response.json()
}
