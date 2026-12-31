/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. MODIFY AT YOUR OWN RISK. */
// import '@nextbasecms/ui/styles.css' // Uncomment this line if `@nextbasecms/ui` in `tsconfig.json` points to `/ui/dist` instead of `/ui/src`
import type { ServerFunctionClient } from 'nextbase'

import config from '@nextbase-config'
import {
  generateNextbaseViewport,
  handleServerFunctions,
  RootLayout,
} from '@nextbasecms/next/layouts'
import React from 'react'

import { importMap } from './admin/importMap.js'
import './custom.css'

export const generateViewport = generateNextbaseViewport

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
  <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>
    {children}
  </RootLayout>
)

export default Layout
