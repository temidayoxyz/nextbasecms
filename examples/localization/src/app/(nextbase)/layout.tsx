/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. MODIFY AT YOUR OWN RISK. */
import configPromise from '@nextbase-config'
import '@nextbasecms/next/css'
import React from 'react'
import { handleServerFunctions, RootLayout } from '@nextbasecms/next/layouts'
import type { ServerFunctionClient } from 'nextbase'
import config from '@nextbase-config'

import './custom.scss'
import { importMap } from './admin/importMap'

type Args = {
  children: React.ReactNode
}

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  })
}

const Layout = ({ children }: Args) => (
  <RootLayout importMap={importMap} config={configPromise} serverFunction={serverFunction}>
    {children}
  </RootLayout>
)

export default Layout
