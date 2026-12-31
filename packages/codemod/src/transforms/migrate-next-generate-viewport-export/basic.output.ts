/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
import config from '@nextbase-config'
import '@nextbasecms/next/css'
import type { ServerFunctionClient } from 'nextbase'
import { generateNextbaseViewport, handleServerFunctions, RootLayout } from '@nextbasecms/next/layouts'
import React from 'react'

import { importMap } from './admin/importMap.js'
import './custom.scss'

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

const Layout = ({ children }: Args) =>
  React.createElement(RootLayout, { config, importMap, serverFunction }, children)

export default Layout