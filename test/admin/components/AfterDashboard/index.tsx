import type { NextbaseServerReactComponent, SanitizedConfig } from 'nextbase'

import React from 'react'

import './index.css'

const baseClass = 'after-dashboard'

export const AfterDashboard: NextbaseServerReactComponent<
  SanitizedConfig['admin']['components']['afterDashboard'][0]
> = () => {
  return (
    <div className={baseClass}>
      <h4>Test Config</h4>
      <p>
        The /test directory is used for create custom configurations and data seeding for developing
        features, writing e2e and integration testing.
      </p>
    </div>
  )
}
