import type { AdminViewServerProps } from 'nextbase'

import { formatAdminURL } from 'nextbase/shared'

import { TanStackLoginForm } from '../login/tanstack.js'
import { TanStackLogoutButton } from '../logout/tanstack.js'
import { TanStackRefreshToken } from '../refresh/tanstack.js'
import { ServerFunctionsView } from './index.js'

export function TanStackServerFunctionsView({ initPageResult }: AdminViewServerProps) {
  const {
    req: {
      nextbase: {
        config: {
          admin: {
            routes: { login: loginRoute },
          },
          routes: { admin: adminRoute },
        },
      },
      user,
    },
  } = initPageResult

  const dashboardURL = formatAdminURL({ adminRoute, path: '' })
  const loginURL = formatAdminURL({ adminRoute, path: loginRoute })

  return (
    <ServerFunctionsView
      isAuthenticated={Boolean(user)}
      login={<TanStackLoginForm dashboardURL={dashboardURL} />}
      logout={<TanStackLogoutButton loginURL={loginURL} />}
      refresh={<TanStackRefreshToken />}
    />
  )
}
