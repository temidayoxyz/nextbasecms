import type { MarkRequired } from 'ts-essentials'

import type { NextbaseRequest } from '../types/index.js'

import { commitFileOperations } from '../uploads/fileVersioning/fileOperationManager.js'

/**
 * complete a transaction calling adapter db.commitTransaction and delete the transactionID from req
 */
export async function commitTransaction(
  req: MarkRequired<Partial<NextbaseRequest>, 'nextbase'>,
): Promise<void> {
  const { nextbase, transactionID } = req

  await nextbase.db.commitTransaction(transactionID!)
  delete req.transactionID
  await commitFileOperations({ req: req as NextbaseRequest })
}
