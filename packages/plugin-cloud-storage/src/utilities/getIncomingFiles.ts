import type { FileData, NextbaseRequest } from 'nextbase'

import type { File } from '../types.js'

interface CloudStorageContext {
  file: NextbaseRequest['file']
  uploadSizes: NextbaseRequest['nextbaseUploadSizes']
}

export function getIncomingFiles({
  data,
  req,
}: {
  data: Partial<FileData>
  req: NextbaseRequest
}): File[] {
  // Fall back to context if req.file was cleared
  const ctx = req.context?._nextbaseCloudStorage as CloudStorageContext | undefined
  const file = req.file ?? ctx?.file
  const nextbaseUploadSizes = req.nextbaseUploadSizes ?? ctx?.uploadSizes

  let files: File[] = []

  if (file && data.filename && data.mimeType) {
    const mainFile: File = {
      buffer: file.data,
      filename: data.filename,
      filesize: file.size,
      mimeType: data.mimeType,
      tempFilePath: file.tempFilePath,
      uploadReference: file.uploadReference,
    }

    files = [mainFile]

    if (data?.variants) {
      Object.entries(data.variants).forEach(([key, resizedFileData]) => {
        if (nextbaseUploadSizes?.[key] && resizedFileData.mimeType) {
          files = files.concat([
            {
              buffer: nextbaseUploadSizes[key],
              filename: `${resizedFileData.filename}`,
              filesize: nextbaseUploadSizes[key].length,
              mimeType: resizedFileData.mimeType,
            },
          ])
        }
      })
    }
  }

  return files
}
