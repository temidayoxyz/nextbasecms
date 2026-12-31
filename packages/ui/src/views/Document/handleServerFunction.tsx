import type { DocumentPreferences, VisibleEntities } from 'nextbase'

import { isEntityHidden } from 'nextbase'
import { applyLocaleFiltering } from 'nextbase/shared'

import type { RenderDocumentServerFunction } from '../../providers/ServerFunctions/index.js'

// eslint-disable-next-line nextbase/no-imports-from-exports-dir -- Server rendering must reference the client bundle for production boundaries.
import { PageLocaleProvider } from '../../exports/client/index.js'
import { getClientConfig } from '../../utilities/getClientConfig.js'
import { renderDocument } from './index.js'

export const renderDocumentHandler: RenderDocumentServerFunction = async (args) => {
  const {
    collectionSlug,
    cookies,
    disableActions,
    docID,
    drawerSlug,
    initialData,
    locale,
    overrideEntityVisibility,
    paramsOverride,
    permissions,
    redirectAfterCreate,
    redirectAfterDelete,
    redirectAfterDuplicate,
    req,
    req: {
      i18n,
      nextbase,
      nextbase: { config },
      user,
    },
    searchParams = {},
    user: userWithReadAccess,
    versions,
  } = args

  const clientConfig = getClientConfig({
    config,
    i18n,
    importMap: req.nextbase.importMap,
    user,
  })
  await applyLocaleFiltering({ clientConfig, config, req })

  let preferences: DocumentPreferences

  if (docID) {
    const preferencesKey = `${collectionSlug}-edit-${docID}`

    preferences = await nextbase
      .find({
        collection: 'nextbase-preferences',
        depth: 0,
        limit: 1,
        overrideAccess: true,
        where: {
          and: [
            {
              key: {
                equals: preferencesKey,
              },
            },
            {
              'user.relationTo': {
                equals: user.collection,
              },
            },
            {
              'user.value': {
                equals: user.id,
              },
            },
          ],
        },
      })
      .then((res) => res.docs[0]?.value as DocumentPreferences)
  }

  const visibleEntities: VisibleEntities = {
    collections: nextbase.config.collections
      .map(({ slug, admin: { hidden } }) => (!isEntityHidden({ hidden, user }) ? slug : null))
      .filter(Boolean),
    globals: nextbase.config.globals
      .map(({ slug, admin: { hidden } }) => (!isEntityHidden({ hidden, user }) ? slug : null))
      .filter(Boolean),
  }

  const { data, Document } = await renderDocument({
    clientConfig,
    disableActions,
    documentSubViewType: 'default',
    drawerSlug,
    i18n,
    importMap: nextbase.importMap,
    initialData,
    initPageResult: {
      collectionConfig: nextbase?.collections?.[collectionSlug]?.config,
      cookies,
      docID,
      globalConfig: nextbase.config.globals.find((global) => global.slug === collectionSlug),
      languageOptions: undefined, // TODO
      locale,
      permissions,
      req,
      translations: undefined, // TODO
      visibleEntities,
    },
    locale,
    overrideEntityVisibility,
    params: paramsOverride ?? {
      segments: ['collections', collectionSlug, String(docID)],
    },
    nextbase,
    permissions,
    redirectAfterCreate,
    redirectAfterDelete,
    redirectAfterDuplicate,
    searchParams,
    server: req.server,
    user: userWithReadAccess,
    versions,
    viewType: 'document',
  })

  return {
    data,
    Document: <PageLocaleProvider locale={locale?.code}>{Document}</PageLocaleProvider>,
    preferences,
  }
}
