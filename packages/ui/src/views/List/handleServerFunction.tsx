import type { CollectionPreferences, ServerFunction, VisibleEntities } from 'nextbase'

import { canAccessAdmin, isEntityHidden, NotFound, UnauthorizedError } from 'nextbase'
import { applyLocaleFiltering } from 'nextbase/shared'

import type {
  RenderListServerFnArgs,
  RenderListServerFnReturnType,
} from '../../elements/ListDrawer/types.js'

import { getClientConfig } from '../../utilities/getClientConfig.js'
import { renderListView } from './index.js'

export const renderListHandler: ServerFunction<
  RenderListServerFnArgs,
  Promise<RenderListServerFnReturnType>
> = async (args) => {
  const {
    collectionSlug,
    cookies,
    disableActions,
    disableBulkDelete,
    disableBulkEdit,
    disableQueryPresets,
    drawerSlug,
    enableRowSelections,
    locale,
    overrideEntityVisibility,
    permissions,
    query,
    redirectAfterDelete,
    redirectAfterDuplicate,
    req,
    req: {
      i18n,
      nextbase,
      nextbase: { config },
      user,
    },
    user: userWithReadAccess,
  } = args

  if (!req.user) {
    throw new UnauthorizedError()
  }

  await canAccessAdmin({ req })

  const collectionConfig = nextbase.collections[collectionSlug]?.config
  if (!collectionConfig) {
    throw new NotFound(req.t)
  }

  const clientConfig = getClientConfig({
    config,
    i18n,
    importMap: nextbase.importMap,
    user,
  })
  await applyLocaleFiltering({ clientConfig, config, req })

  const preferencesKey = `collection-${collectionSlug}`

  const preferences = await nextbase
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
    .then((res) => res.docs[0]?.value as CollectionPreferences)

  const visibleEntities: VisibleEntities = {
    collections: nextbase.config.collections
      .map(({ slug, admin: { hidden } }) => (!isEntityHidden({ hidden, user }) ? slug : null))
      .filter(Boolean),
    globals: nextbase.config.globals
      .map(({ slug, admin: { hidden } }) => (!isEntityHidden({ hidden, user }) ? slug : null))
      .filter(Boolean),
  }

  const { List } = await renderListView({
    clientConfig,
    disableActions,
    disableBulkDelete,
    disableBulkEdit,
    disableQueryPresets,
    drawerSlug,
    enableRowSelections,
    i18n,
    importMap: nextbase.importMap,
    initPageResult: {
      collectionConfig,
      cookies,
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
    params: {
      segments: ['collections', collectionSlug],
    },
    nextbase,
    permissions,
    query,
    redirectAfterDelete,
    redirectAfterDuplicate,
    searchParams: {},
    server: req.server,
    user: userWithReadAccess,
    viewType: 'list',
  })

  return {
    List,
    preferences,
  }
}
