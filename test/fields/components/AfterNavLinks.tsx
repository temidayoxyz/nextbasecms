'use client'

import type { NextbaseClientReactComponent, SanitizedConfig } from 'nextbase'

import { NavGroup, useConfig } from '@nextbasecms/ui'
import LinkImport from 'next/link.js'
const Link = 'default' in LinkImport ? LinkImport.default : LinkImport
import React from 'react'

const baseClass = 'after-nav-links'

export const AfterNavLinks: NextbaseClientReactComponent<
  SanitizedConfig['admin']['components']['afterNavLinks'][0]
> = () => {
  const {
    config: {
      routes: { admin: adminRoute },
    },
  } = useConfig()

  return (
    <NavGroup key="extra-links" label="Extra Links">
      {/* Open link to nextbase admin url */}
      {/* <Link href={`${adminRoute}/collections/uploads`}>Internal Nextbase Admin Link</Link> */}
      {/* Open link to nextbase admin url with prefiltered query */}
      <Link href={`${adminRoute}/collections/uploads?page=1&search=jpg&limit=10`}>
        Prefiltered Media
      </Link>
    </NavGroup>
  )
}
