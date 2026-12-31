import type { Nextbase } from 'nextbase'

import path from 'node:path'

export const getUploadDirectories = ({ nextbase }: { nextbase: Nextbase }): string[] => {
  const directories = nextbase.config.collections.flatMap((collection) => {
    if (
      !collection.upload ||
      collection.upload.disableLocalStorage ||
      !collection.upload.staticDir
    ) {
      return []
    }

    return [path.resolve(collection.upload.staticDir)]
  })

  return [...new Set(directories)]
}
