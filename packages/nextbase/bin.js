#!/usr/bin/env node

import { Command } from 'commander'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const bootstrap = new Command()
  .helpOption(false)
  .allowUnknownOption()
  .argument('[args...]')
  .option('--disable-transpile')
  .option('--use-swc')
  .parse(process.argv)
const { disableTranspile, useSwc } = bootstrap.opts()

process.argv = [...process.argv.slice(0, 2), ...bootstrap.args]

if (disableTranspile) {
  const start = async () => {
    const { bin } = await import('./dist/cli/index.js')
    await bin()
  }

  await start()
} else {
  const filename = fileURLToPath(import.meta.url)
  const dirname = path.dirname(filename)
  const url = pathToFileURL(dirname).toString() + '/'

  if (!useSwc) {
    const start = async () => {
      // Use tsx
      const { tsImport } = await import('tsx/esm/api')
      // A new workspace checkout has TypeScript sources before the first build.
      const entry =
        !existsSync(new URL('./dist/cli/index.js', import.meta.url)) &&
        existsSync(new URL('./src/cli/index.ts', import.meta.url))
          ? './src/cli/index.ts'
          : './dist/cli/index.js'

      const { bin } = await tsImport(entry, url)
      await bin()
    }

    await start()
  } else if (useSwc) {
    const { register } = await import('node:module')

    try {
      register('@swc-node/register/esm', url)
    } catch (_) {
      console.error(
        '@swc-node/register is not installed. Please install @swc-node/register in your project, if you want to use swc in nextbase run.',
      )
    }

    const start = async () => {
      const { bin } = await import('./dist/cli/index.js')
      await bin()
    }

    await start()
  }
}
