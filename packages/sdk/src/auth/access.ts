import type { NextbaseTypesShape, SanitizedPermissions } from 'nextbase'

import type { NextbaseSDK } from '../index.js'

/**
 * `access` takes no options yet. The object is there so options can be added without a breaking change.
 */
export type AccessOptions = Record<string, never>

export async function access<T extends NextbaseTypesShape>(
  sdk: NextbaseSDK<T>,
  _options: AccessOptions,
  init?: RequestInit,
): Promise<SanitizedPermissions> {
  const response = await sdk.request({
    init,
    method: 'GET',
    path: '/access',
  })

  return response.json()
}
