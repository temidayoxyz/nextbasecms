import type { CustomComponent, NextbaseServerReactComponent } from 'nextbase'

import { RenderServerComponent } from '@nextbasecms/ui/elements/RenderServerComponent'
import React from 'react'

import { Banner } from '../Banner/index.js'

export const AfterDashboardClient: NextbaseServerReactComponent<CustomComponent> = ({ nextbase }) => {
  if (!nextbase?.config || !nextbase?.importMap) {
    return (
      <Banner>
        <p>Admin Dependency test component:</p>
        <p>No nextbase context available</p>
      </Banner>
    )
  }

  return (
    <Banner>
      <p>Admin Dependency test component:</p>
      {RenderServerComponent({
        Component: nextbase.config.admin.dependencies?.myTestComponent,
        importMap: nextbase.importMap,
      })}
    </Banner>
  )
}
