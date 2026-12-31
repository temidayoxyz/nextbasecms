import fs from 'fs/promises'

import type { Nextbase } from '../index.js'
import type { NextbaseRequest } from '../types/index.js'
import type { FileToSave } from './types.js'

import { FileUploadError } from '../errors/index.js'
import { assertNoValidationWrite } from '../utilities/assertNoValidationWrite.js'
import { saveBufferToFile } from './saveBufferToFile.js'

export const uploadFiles = async (
  nextbase: Nextbase,
  files: FileToSave[],
  req: NextbaseRequest,
): Promise<void> => {
  assertNoValidationWrite(req)

  try {
    await Promise.all(
      files.map(async (file) => {
        if ('sourcePath' in file) {
          await fs.copyFile(file.sourcePath, file.path)
        } else {
          await saveBufferToFile(file.buffer, file.path)
        }
      }),
    )
  } catch (err) {
    nextbase.logger.error(err)
    throw new FileUploadError(req.t)
  }
}
