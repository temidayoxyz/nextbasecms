import type { Nextbase } from '../../../index.js'
import type { AuthArgs, AuthResult } from '../auth.js'

import { createNextbaseRequest } from '../../../utilities/createNextbaseRequest.js'
import { auth as authOperation } from '../auth.js'

export const authLocal = async (nextbase: Nextbase, options: AuthArgs): Promise<AuthResult> => {
  const { headers, req } = options

  return await authOperation({
    canSetHeaders: Boolean(options.canSetHeaders),
    headers,
    req: await createNextbaseRequest({ nextbase, req: req ?? { headers } }),
  })
}
