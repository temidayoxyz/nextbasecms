import type { ChildProcessWithoutNullStreams } from 'child_process'
import type { Nextbase } from 'nextbase'

import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const installNodeModules = async (args: { nextbase: Nextbase }): Promise<void> => {
  const { nextbase } = args

  let installing = false

  return new Promise(function (resolve) {
    // Install the node modules for the Next.js app
    const installation = spawn('pnpm', ['install', '--ignore-workspace'], {
      cwd: path.resolve(dirname, './next-app'),
    })

    installation.stdout.on('data', (data) => {
      if (!installing) {
        nextbase.logger.info('Installing Next.js...')
        installing = true
      }

      nextbase.logger.info(data.toString())
    })

    installation.stderr.on('data', (data) => {
      nextbase.logger.error(data.toString())
    })

    installation.on('exit', () => {
      nextbase.logger.info('Done')
      resolve()
    })
  })
}

const bootNextApp = async (args: { nextbase: Nextbase }): Promise<ChildProcessWithoutNullStreams> => {
  const { nextbase } = args

  let started = false

  return new Promise(function (resolve, reject) {
    // Boot up the Next.js app
    const app = spawn('pnpm', ['dev'], {
      cwd: path.resolve(dirname, './next-app'),
    })

    app.stdout.on('data', (data) => {
      if (!started) {
        nextbase.logger.info('Starting Next.js...')
        started = true
      }

      nextbase.logger.info(data.toString())

      if (data.toString().includes('Ready in')) {
        resolve(app)
      }
    })

    app.stderr.on('data', (data) => {
      nextbase.logger.error(data.toString())
    })

    app.on('exit', (code) => {
      nextbase.logger.info(`Next.js exited with code ${code}`)
      reject()
    })
  })
}

export const startLivePreviewDemo = async (args: {
  nextbase: Nextbase
}): Promise<ChildProcessWithoutNullStreams> => {
  await installNodeModules(args)
  const process = await bootNextApp(args)

  return process
}
