import type {
  DocumentTabConfig,
  DocumentTabServerPropsOnly,
  NextbaseRequest,
  SanitizedCollectionConfig,
  SanitizedGlobalConfig,
  SanitizedPermissions,
} from 'nextbase'
import type React from 'react'

import { Fragment } from 'react'

// eslint-disable-next-line nextbase/no-imports-from-exports-dir -- Server component must reference exports dir for proper client boundary
import { DocumentTabLink } from '../../../../exports/client/index.js'
import { RenderServerComponent } from '../../../RenderServerComponent/index.js'
import './index.css'

export const baseClass = 'doc-tab'

export const DefaultDocumentTab: React.FC<{
  apiURL?: string
  collectionConfig?: SanitizedCollectionConfig
  globalConfig?: SanitizedGlobalConfig
  path?: string
  permissions?: SanitizedPermissions
  req: NextbaseRequest
  tabConfig: { readonly Pill_Component?: React.FC } & DocumentTabConfig
  user?: NextbaseRequest['user']
}> = (props) => {
  const {
    apiURL,
    collectionConfig,
    globalConfig,
    permissions,
    req,
    tabConfig: { href: tabHref, isActive: tabIsActive, label, newTab, Pill, Pill_Component },
    user,
  } = props

  let href = typeof tabHref === 'string' ? tabHref : ''
  let isActive = typeof tabIsActive === 'boolean' ? tabIsActive : false

  if (typeof tabHref === 'function') {
    href = tabHref({
      apiURL,
      collection: collectionConfig,
      global: globalConfig,
      routes: req.nextbase.config.routes,
    })
  }

  if (typeof tabIsActive === 'function') {
    isActive = tabIsActive({
      href,
    })
  }

  const labelToRender =
    typeof label === 'function'
      ? label({
          t: req.i18n.t,
        })
      : label

  return (
    <DocumentTabLink
      adminRoute={req.nextbase.config.routes.admin}
      ariaLabel={
        !Pill && Pill_Component && href === '/versions' && typeof labelToRender === 'string'
          ? labelToRender
          : undefined
      }
      baseClass={baseClass}
      href={href}
      isActive={isActive}
      newTab={newTab}
    >
      <span className={`${baseClass}__label`}>
        {labelToRender}
        {Pill || Pill_Component ? (
          <Fragment>
            &nbsp;
            {RenderServerComponent({
              Component: Pill,
              Fallback: Pill_Component,
              importMap: req.nextbase.importMap,
              serverProps: {
                i18n: req.i18n,
                nextbase: req.nextbase,
                permissions,
                req,
                server: req.server,
                user,
              } satisfies DocumentTabServerPropsOnly,
            })}
          </Fragment>
        ) : null}
      </span>
    </DocumentTabLink>
  )
}
