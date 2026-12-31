import LinkWithDefault from 'next/link.js'
import React from 'react'

import { getFooter } from '../../_api/getFooter.js'
import { Gutter } from '../Gutter/index.js'
import { CMSLink } from '../Link/index.js'
import classes from './index.module.scss'

const Link = 'default' in LinkWithDefault ? LinkWithDefault.default : LinkWithDefault

export async function Footer() {
  const footer = await getFooter()

  const navItems = footer?.navItems || []

  return (
    <footer className={classes.footer}>
      <Gutter className={classes.wrap}>
        <Link href="/">
          <picture>
            <img
              alt="Nextbase Logo"
              className={classes.logo}
              src="https://raw.githubusercontent.com/nextbasecms/nextbase/main/packages/ui/src/assets/nextbase-logo-light.svg"
            />
          </picture>
        </Link>
        <nav className={classes.nav}>
          {navItems.map(({ link }, i) => {
            return <CMSLink key={i} {...link} />
          })}
          <Link href="/admin">Admin</Link>
          <Link href="/test/live-preview">
            Source Code
          </Link>
          <Link href="https://example.invalid/nextbase">Nextbase</Link>
        </nav>
      </Gutter>
    </footer>
  )
}
