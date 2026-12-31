import type { ImportMap, NextbaseComponent } from 'nextbase'

import { getFromImportMap, isReactServerComponentOrFunction } from 'nextbase/shared'
import React from 'react'

/**
 * Renders a Nextbase server component on-demand using TanStack Start's RSC runtime.
 * Use this in `createServerFn` handlers when you need to render a server component
 * outside of the initial page data fetch (e.g. for drawers, dynamic widgets).
 *
 * Returns `null` if the component is not found or is not a server component.
 */
export async function renderNextbaseComponentOnServer({
  componentPath,
  importMap,
  props,
}: {
  componentPath: NextbaseComponent
  importMap: ImportMap
  props: Record<string, unknown>
}): Promise<null | React.ReactNode> {
  const Component = getFromImportMap<React.ComponentType>({
    importMap,
    NextbaseComponent: componentPath,
    schemaPath: '',
  })

  if (!Component) {
    return null
  }

  if (!isReactServerComponentOrFunction(Component)) {
    return null
  }

  const { renderServerComponent } = await import('@tanstack/react-start/rsc')

  return renderServerComponent(React.createElement(Component, props))
}
