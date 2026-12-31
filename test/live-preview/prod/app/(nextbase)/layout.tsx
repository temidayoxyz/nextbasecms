/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. MODIFY AT YOUR OWN RISK. */
import type { ServerFunctionClient } from 'nextbase'

import config from '@nextbase-config'
import '@nextbasecms/next/css'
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
