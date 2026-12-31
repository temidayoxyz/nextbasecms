import type { CollectionAfterChangeHook, CollectionConfig } from 'nextbase'

import type { NoLocalStorageHookVariantMedia as NoLocalStorageHookVariantMediaDoc } from '../../nextbase-types.js'

import { noLocalStorageStoredFiles } from '../../hookVariantFixtures.js'
import { noLocalStorageHookVariantMediaSlug } from '../../shared.js'

/** Keeps each variant file by its name, as a storage adapter does. */
const storeVariantFiles: CollectionAfterChangeHook<NoLocalStorageHookVariantMediaDoc> = ({
  doc,
  req,
}) => {
  for (const [variantName, variant] of Object.entries(doc.variants ?? {})) {
    const buffer = req.nextbaseUploadSizes?.[variantName]

    if (buffer && variant?.filename) {
      noLocalStorageStoredFiles.set(variant.filename, buffer)
    }
  }
}

/**
 * The `frames` hook owns `front` and `back` for videos. Local storage is off and there is no
 * storage adapter, so Nextbase does not look in storage for free names.
 */
export const NoLocalStorageHookVariantMedia: CollectionConfig = {
  slug: noLocalStorageHookVariantMediaSlug,
  fields: [],
  hooks: {
    afterChange: [storeVariantFiles],
  },
  upload: {
    disableLocalStorage: true,
    mimeTypes: ['video/*'],
  },
  versions: false,
}
