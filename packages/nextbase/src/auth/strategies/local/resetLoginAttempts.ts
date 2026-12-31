import type { SanitizedCollectionConfig, TypeWithID } from '../../../collections/config/types.js'
import type { Nextbase } from '../../../index.js'
import type { NextbaseRequest } from '../../../types/index.js'

import { assertNoValidationWrite } from '../../../utilities/assertNoValidationWrite.js'

type Args = {
  collection: SanitizedCollectionConfig
  doc: Record<string, unknown> & TypeWithID
  nextbase: Nextbase
  req: NextbaseRequest
}

export const resetLoginAttempts = async ({
  collection,
  doc,
  nextbase,
  req,
}: Args): Promise<void> => {
  assertNoValidationWrite(req)

  if (
    !('lockUntil' in doc && typeof doc.lockUntil === 'string') &&
    (!('loginAttempts' in doc) || doc.loginAttempts === 0)
  ) {
    return
  }
  await nextbase.db.updateOne({
    id: doc.id,
    collection: collection.slug,
    data: {
      lockUntil: null,
      loginAttempts: 0,
    },
    req,
    returning: false,
  })
}
