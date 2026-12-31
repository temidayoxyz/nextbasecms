import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { Gutter } from '../Gutter'
import { HeaderNav } from './Nav'
import classes from './index.module.scss'

export const Header = () => {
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
        <HeaderNav />
      </Gutter>
    </header>
  )
}
