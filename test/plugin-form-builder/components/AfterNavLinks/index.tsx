'use client'

import type { NextbaseClientReactComponent, SanitizedConfig } from 'nextbase'

import { useConfig } from '@nextbasecms/ui'
import LinkImport from 'next/link.js'
import React from 'react'

const Link = 'default' in LinkImport ? LinkImport.default : LinkImport

export const AfterNavLinks: NextbaseClientReactComponent<
  SanitizedConfig['admin']['components']['afterNavLinks'][0]
> = () => {
  const {
    config: {
      routes: { admin: adminRoute },
    },
  } = useConfig()

  return (
    <div
      style={{
        marginTop: 'var(--spacer-4)',
        padding: '0 var(--spacer-4)',
        width: '100%',
      }}
    >
      <Link
        href={`${adminRoute}/upload-form-test`}
        style={{ color: 'var(--color-text)', textDecoration: 'none' }}
      >
        Upload Form Test
      </Link>
    </div>
  )
}
