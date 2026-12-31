import type { CollectionPopulationRequestHandler, LivePreviewMessageEvent } from './types.js'

import { isLivePreviewEvent } from './isLivePreviewEvent.js'
import { mergeData } from './mergeData.js'

const _nextbaseLivePreview: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  previousData: any
} = {
  /**
   * Each time the data is merged, cache the result as a `previousData` variable
   * This will ensure changes compound overtop of each other
   */
  previousData: undefined,
}

// Reset the internal cached merged data. This is useful when navigating
// between routes where a new subscription should not inherit prior data.
export const resetCache = (): void => {
  _nextbaseLivePreview.previousData = undefined
}

export const handleMessage = async <T extends Record<string, any>>(args: {
  apiRoute?: string
  depth?: number
  event: LivePreviewMessageEvent<T>
  initialData: T
  requestHandler?: CollectionPopulationRequestHandler
  serverURL: string
}): Promise<T> => {
  const { apiRoute, depth, event, initialData, requestHandler, serverURL } = args

  if (isLivePreviewEvent(event, serverURL)) {
    const { collectionSlug, data, globalSlug, locale } = event.data

    // Only attempt to merge when we have a clear target
    // Either a collectionSlug or a globalSlug must be present
    if (!collectionSlug && !globalSlug) {
      return initialData
    }

    const mergedData = await mergeData<T>({
      apiRoute,
      collectionSlug,
      depth,
      globalSlug,
      incomingData: data,
      initialData: _nextbaseLivePreview?.previousData || initialData,
      locale,
      requestHandler,
      serverURL,
    })

    _nextbaseLivePreview.previousData = mergedData

    return mergedData
  }

  if (!_nextbaseLivePreview.previousData) {
    _nextbaseLivePreview.previousData = initialData
  }

  return _nextbaseLivePreview.previousData as T
}
