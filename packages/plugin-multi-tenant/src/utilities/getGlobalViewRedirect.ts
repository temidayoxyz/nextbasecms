import type { Nextbase, ServerAdapter, User, ViewTypes } from 'nextbase'

import { formatAdminURL, hasAutosaveEnabled } from 'nextbase/shared'

import type { MultiTenantPluginConfig } from '../types.js'

import { getCollectionIDType } from './getCollectionIDType.js'
import { getTenantFromCookie } from './getTenantFromCookie.js'
import { getTenantOptions } from './getTenantOptions.js'

type Args = {
  /**
   * This is no longer needed and is handled internally.
   *
   * @deprecated
   */
  basePath?: string
  docID?: number | string
  headers: Headers
  nextbase: Nextbase
  server: ServerAdapter
  slug: string
  tenantFieldName: string
  tenantsArrayFieldName: string
  tenantsArrayTenantFieldName: string
  tenantsCollectionSlug: string
  useAsTitle: string
  user?: User
  userHasAccessToAllTenants: Required<MultiTenantPluginConfig>['userHasAccessToAllTenants']
  view: ViewTypes
}
export async function getGlobalViewRedirect({
  slug: collectionSlug,
  docID,
  headers,
  nextbase,
  server,
  tenantFieldName,
  tenantsArrayFieldName,
  tenantsArrayTenantFieldName,
  tenantsCollectionSlug,
  useAsTitle,
  user,
  userHasAccessToAllTenants,
  view,
}: Args): Promise<string | void> {
  const idType = getCollectionIDType({
    collectionSlug: tenantsCollectionSlug,
    nextbase,
  })
  const selectedTenant = getTenantFromCookie(headers, idType)
  let redirectRoute: `/${string}` | void = undefined

  if (!user) {
    return server.unauthorized()
  }

  const hasAccessToAllTenants = userHasAccessToAllTenants(user)
  const tenantOptions = await getTenantOptions({
    hasAccessToAllTenants,
    nextbase,
    tenantsArrayFieldName,
    tenantsArrayTenantFieldName,
    tenantsCollectionSlug,
    useAsTitle,
    user,
  })
  const tenant =
    tenantOptions.find(({ value }) => String(value) === String(selectedTenant))?.value ??
    tenantOptions[0]?.value ??
    null

  if (tenant) {
    try {
      const globalTenantDoc = await nextbase.findOne({
        collection: collectionSlug,
        depth: 0,
        overrideAccess: false,
        select: {
          id: true,
        },
        user,
        where: {
          [tenantFieldName]: {
            in: [tenant],
          },
        },
      })

      const globalTenantDocID = globalTenantDoc?.id

      if (view === 'document') {
        // global tenant document edit view
        if (globalTenantDocID && docID !== globalTenantDocID) {
          // tenant document already exists but does not match current route docID
          // redirect to matching tenant docID from query
          redirectRoute = `/collections/${collectionSlug}/${globalTenantDocID}`
        } else if (docID && !globalTenantDocID) {
          // a docID was found in the route but no global document with this tenant exists
          // so we need to generate a redirect to the create route
          redirectRoute = await generateCreateRedirect({
            collectionSlug,
            nextbase,
            tenantFieldName,
            tenantID: tenant,
            user,
          })
        }
      } else if (view === 'list') {
        // global tenant document list view
        if (globalTenantDocID) {
          // tenant document exists, redirect from list view to the document edit view
          redirectRoute = `/collections/${collectionSlug}/${globalTenantDocID}`
        } else {
          // no matching document was found for the current tenant
          // so we need to generate a redirect to the create route
          redirectRoute = await generateCreateRedirect({
            collectionSlug,
            nextbase,
            tenantFieldName,
            tenantID: tenant,
            user,
          })
        }
      }
    } catch (e: unknown) {
      const prefix = `${e && typeof e === 'object' && 'message' in e && typeof e.message === 'string' ? `${e.message} - ` : ''}`
      nextbase.logger.error(e, `${prefix}Multi Tenant Redirect Error`)
    }
  } else {
    // no tenants were found, redirect to the admin view
    return formatAdminURL({
      adminRoute: nextbase.config.routes.admin,
      path: '',
      serverURL: nextbase.config.serverURL,
    })
  }

  if (redirectRoute) {
    return formatAdminURL({
      adminRoute: nextbase.config.routes.admin,
      path: redirectRoute,
      serverURL: nextbase.config.serverURL,
    })
  }

  // no redirect is needed
  // the current route is valid
  return undefined
}

type GenerateCreateArgs = {
  collectionSlug: string
  nextbase: Nextbase
  tenantFieldName: string
  tenantID: number | string
  user: User
}
/**
 * Generate a redirect URL for creating a new document in a multi-tenant collection.
 *
 * If autosave is enabled on the collection, we need to create the document and then redirect to it.
 * Otherwise we can redirect to the default create route.
 */
async function generateCreateRedirect({
  collectionSlug,
  nextbase,
  tenantFieldName,
  tenantID,
  user,
}: GenerateCreateArgs): Promise<`/${string}` | undefined> {
  const collectionConfig = nextbase.collections[collectionSlug]?.config
  if (hasAutosaveEnabled(collectionConfig!)) {
    // Autosave is enabled, create a document first
    try {
      const doc = await nextbase.create({
        collection: collectionSlug,
        data: {
          [tenantFieldName]: tenantID,
        },
        depth: 0,
        draft: true,
        overrideAccess: false,
        select: {
          id: true,
        },
        user,
      })
      return `/collections/${collectionSlug}/${doc.id}`
    } catch (error) {
      nextbase.logger.error(
        error,
        `Error creating autosave global multi tenant document for ${collectionSlug}`,
      )
    }

    return '/'
  }

  // Autosave is not enabled, redirect to default create route
  return `/collections/${collectionSlug}/create`
}
