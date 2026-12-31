import Image from 'next/image'
import Link from 'next/link'
import { getNextbase } from 'nextbase'
import React from 'react'

import config from '../../../../nextbase.config'
import { CMSLink } from '../CMSLink'
import { Gutter } from '../Gutter'
import classes from './index.module.scss'

export const Header = async () => {
  const nextbase = await getNextbase({ config })

  const mainMenu = await nextbase.findGlobal({
    slug: 'main-menu',
    depth: 1,
    overrideAccess: true,
  })

  const { navItems } = mainMenu

  const hasNavItems = navItems && Array.isArray(navItems) && navItems.length > 0

  return (
    <header className={classes.header}>
      <Gutter className={classes.wrap}>
        <Link className={classes.logo} href="/">
          <picture>
            <source
              media="(prefers-color-scheme: dark)"
              srcSet="https://raw.githubusercontent.com/nextbasecms/nextbase/main/packages/ui/src/assets/nextbase-logo-light.svg"
            />
            <Image
              alt="Nextbase Logo"
              height={30}
              src="https://raw.githubusercontent.com/nextbasecms/nextbase/main/packages/ui/src/assets/nextbase-logo-dark.svg"
              width={150}
            />
          </picture>
        </Link>
        {hasNavItems && (
          <nav className={classes.nav}>
            {navItems.map(({ link }, i) => {
              const sanitizedLink = {
                ...link,
                type: link.type ?? undefined,
                newTab: link.newTab ?? false,
                url: link.url ?? undefined,
              }

              return <CMSLink key={i} {...sanitizedLink} />
            })}
          </nav>
        )}
      </Gutter>
    </header>
  )
}
