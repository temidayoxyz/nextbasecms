import type { AdminViewServerProps } from 'nextbase'

import { Button } from '@nextbasecms/ui'
import { MinimalTemplate } from '@nextbasecms/ui/rsc'
import React from 'react'

import { customViewPath } from '../../../shared.js'
import './index.css'

const baseClass = 'custom-minimal-view'

export function CustomMinimalView({ initPageResult }: AdminViewServerProps) {
  const {
    req: {
      nextbase: {
        config: {
          routes: { admin: adminRoute },
        },
      },
    },
  } = initPageResult

  return (
    <MinimalTemplate className={baseClass}>
      <div className={`${baseClass}__content`}>
        <h1>Custom Admin View</h1>
        <p>Here is a custom admin view that was added in the Nextbase config.</p>
        <div className={`${baseClass}__controls`}>
          <div className="custom-view__controls">
            <Button buttonStyle="secondary" el="link" to={`${adminRoute}`}>
              Go to Dashboard
            </Button>
            &nbsp; &nbsp; &nbsp;
            <Button buttonStyle="secondary" el="link" to={`${adminRoute}/${customViewPath}`}>
              Go to Custom View
            </Button>
          </div>
        </div>
      </div>
    </MinimalTemplate>
  )
}
