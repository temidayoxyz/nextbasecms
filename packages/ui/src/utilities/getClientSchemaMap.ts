import type { I18n, I18nClient } from '@nextbasecms/translations'
import type { ClientConfig, ClientFieldSchemaMap, FieldSchemaMap, Nextbase } from 'nextbase'

import { cache } from 'react'

import { buildClientFieldSchemaMap } from './buildClientFieldSchemaMap/index.js'

let cachedClientSchemaMap = global._nextbase_clientSchemaMap

if (!cachedClientSchemaMap) {
  cachedClientSchemaMap = global._nextbase_clientSchemaMap = null
}

export const getClientSchemaMap = cache(
  (args: {
    collectionSlug?: string
    config: ClientConfig
    globalSlug?: string
    i18n: I18nClient
    nextbase: Nextbase
    schemaMap: FieldSchemaMap
    widgetSlug?: string
  }): ClientFieldSchemaMap => {
    const { collectionSlug, config, globalSlug, i18n, nextbase, schemaMap, widgetSlug } = args

    if (!cachedClientSchemaMap || global._nextbase_doNotCacheClientSchemaMap) {
      cachedClientSchemaMap = new Map()
    }

    // Labels are translated while building the map, so it has to be cached per language
    const cacheKey = `${i18n.language}:${collectionSlug || globalSlug || `widget:${widgetSlug}`}`
    let cachedEntityClientFieldMap = cachedClientSchemaMap.get(cacheKey)

    if (cachedEntityClientFieldMap) {
      return cachedEntityClientFieldMap
    }

    cachedEntityClientFieldMap = new Map()

    const { clientFieldSchemaMap: entityClientFieldMap } = buildClientFieldSchemaMap({
      collectionSlug,
      config,
      globalSlug,
      i18n: i18n as I18n,
      nextbase,
      schemaMap,
      widgetSlug,
    })

    cachedClientSchemaMap.set(cacheKey, entityClientFieldMap)

    global._nextbase_clientSchemaMap = cachedClientSchemaMap

    global._nextbase_doNotCacheClientSchemaMap = false

    return entityClientFieldMap
  },
)
