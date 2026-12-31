import LinkWithDefault from 'next/link.js'
import React from 'react'

import { getHeader } from '../../_api/getHeader.js'
import { Gutter } from '../Gutter/index.js'
import classes from './index.module.scss'
import { HeaderNav } from './Nav/index.js'

const Link = 'default' in LinkWithDefault ? LinkWithDefault.default : LinkWithDefault

export async function Header() {
  const header = await getHeader()

  return (
    <header className={classes.header}>
      <Gutter className={classes.wrap}>
        <Link href="/live-preview">
          <img
            alt="Nextbase Logo"
            className={classes.logo}
            src="https://raw.githubusercontent.com/nextbasecms/nextbase/main/packages/ui/src/assets/nextbase-logo-dark.svg"
          />
        </Link>
        <HeaderNav header={header} />
      </Gutter>
    </header>
  )
}
