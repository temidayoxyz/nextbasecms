import type { FileData, NextbaseRequest } from 'nextbase'

import type { File } from '../types.js'

export function getIncomingFiles({
  data,
  req,
}: {
  data: Partial<FileData>
  req: NextbaseRequest
}): File[] {
  const file = req.file

  let files: File[] = []

  if (file && data.filename && data.mimeType) {
    const mainFile: File = {
      buffer: file.data,
      filename: data.filename,
      filesize: file.size,
      mimeType: data.mimeType,
      tempFilePath: file.tempFilePath,
    }

    files = [mainFile]

    if (data?.variants) {
      Object.entries(data.variants).forEach(([key, resizedFileData]) => {
        if (req.nextbaseUploadSizes?.[key] && resizedFileData.mimeType) {
          files = files.concat([
            {
              buffer: req.nextbaseUploadSizes[key],
              filename: `${resizedFileData.filename}`,
              filesize: req.nextbaseUploadSizes[key].length,
              mimeType: resizedFileData.mimeType,
            },
          ])
        }
      })
    }
  }

  return files
}
