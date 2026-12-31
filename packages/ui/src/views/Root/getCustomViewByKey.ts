import type { SanitizedConfig } from 'nextbase'

import type { ViewFromConfig } from './getCustomViewByRoute.js'

export const getCustomViewByKey = ({
  config,
  viewKey,
}: {
  config: SanitizedConfig
  viewKey: string
}): {
  view: ViewFromConfig
  viewKey: string
} | null => {
  const customViewComponent = config.admin.components?.views?.[viewKey]

  if (!customViewComponent) {
    return null
  }

  return {
    view: {
      nextbaseComponent: customViewComponent.Component,
    },
    viewKey,
  }
}
