import type { ServerProps } from 'nextbase'
import type React from 'react'

import { NextbaseLogo } from '../../graphics/Logo/index.js'
import { RenderServerComponent } from '../RenderServerComponent/index.js'

export const Logo: React.FC<ServerProps> = (props) => {
  const { i18n, locale, params, nextbase, permissions, searchParams, user } = props

  const {
    admin: {
      components: {
        graphics: { Logo: CustomLogo } = {
          Logo: undefined,
        },
      } = {},
    } = {},
  } = nextbase.config

  return RenderServerComponent({
    Component: CustomLogo,
    Fallback: NextbaseLogo,
    importMap: nextbase.importMap,
    serverProps: {
      i18n,
      locale,
      params,
      nextbase,
      permissions,
      searchParams,
      user,
    },
  })
}
