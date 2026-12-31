import type {
  NextbaseRequest,
  SanitizedCollectionConfig,
  SanitizedGlobalConfig,
  SanitizedPermissions,
} from 'nextbase'

import React from 'react'

// eslint-disable-next-line nextbase/no-imports-from-exports-dir -- Server component must reference exports dir for proper client boundary
import { DocumentHeaderRoot, Gutter, RenderTitle } from '../../exports/client/index.js'
import { DocumentTabs } from './Tabs/index.js'
import './index.css'

const baseClass = `doc-header`

/**
 * @internal
 */
export const DocumentHeader: React.FC<{
  AfterHeader?: React.ReactNode
  collectionConfig?: SanitizedCollectionConfig
  globalConfig?: SanitizedGlobalConfig
  hideTabs?: boolean
  permissions: SanitizedPermissions
  req: NextbaseRequest
  user?: NextbaseRequest['user']
}> = (props) => {
  const { AfterHeader, collectionConfig, globalConfig, hideTabs, permissions, req, user } = props

  return (
    <DocumentHeaderRoot>
      <RenderTitle className={`${baseClass}__title`} />
      {!hideTabs && (
        <DocumentTabs
          collectionConfig={collectionConfig}
          globalConfig={globalConfig}
          permissions={permissions}
          req={req}
          user={user}
        />
      )}
      {AfterHeader ? <div className={`${baseClass}__after-header`}>{AfterHeader}</div> : null}
    </DocumentHeaderRoot>
  )
}
