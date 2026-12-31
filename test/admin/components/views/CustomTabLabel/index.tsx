import type { DocumentViewServerProps } from 'nextbase'

import { SetStepNav } from '@nextbasecms/ui'
import React, { Fragment } from 'react'

import { customTabLabelViewTitle } from '../../../shared.js'

export function CustomTabLabelView({ initPageResult }: DocumentViewServerProps) {
  if (!initPageResult) {
    return null
  }

  return (
    <Fragment>
      <SetStepNav
        nav={[
          {
            label: 'Custom Tab View',
          },
        ]}
      />
      <div
        style={{
          marginTop: 'calc(var(--base) * 2)',
          paddingLeft: 'var(--gutter-h)',
          paddingRight: 'var(--gutter-h)',
        }}
      >
        <h1 id="custom-view-title">{customTabLabelViewTitle}</h1>
        <p>This custom view was added through the Nextbase config:</p>
        <ul>
          <li>
            <code>components.views[key].Component</code>
          </li>
        </ul>
      </div>
    </Fragment>
  )
}
