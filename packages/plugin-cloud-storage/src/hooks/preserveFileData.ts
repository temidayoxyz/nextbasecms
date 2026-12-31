import type { CollectionBeforeChangeHook, FileData, TypeWithID } from 'nextbase'

/**
 * Preserves req.file in req.context and ensures nested calls don't overwrite the original file data.
 */
export const getPreserveFileDataHook =
  (): CollectionBeforeChangeHook<FileData & TypeWithID> =>
  ({ req }) => {
    if (req.file && !req.context?._nextbaseCloudStorage) {
      req.context = req.context || {}
      req.context._nextbaseCloudStorage = {
        file: req.file,
        uploadSizes: req.nextbaseUploadSizes,
      }
    }
  }
