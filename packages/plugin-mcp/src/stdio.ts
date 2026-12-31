import type { Config, Plugin, SanitizedConfig } from 'nextbase'

/* eslint-disable no-console */
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createNextbaseRequest, getNextbase } from 'nextbase'
import { findConfig, loadEnv } from 'nextbase/node'

import type { SanitizedMCPPluginConfig } from './types.js'

import { getAuthorizedMCP } from './endpoint/access.js'
import { buildMcpServer } from './mcp/buildMcpServer.js'
import { sanitizeMCPConfig } from './mcp/sanitizeMCPConfig.js'
import { getPluginConfig } from './utils/getPluginConfig.js'
import { resolveProjectRoot } from './utils/resolveProjectRoot.js'

/**
 * Starts Nextbase's MCP server over stdin and stdout.
 *
 * Set `NEXTBASE_MCP_AUTHORIZATION` to authenticate. In development,
 * `NEXTBASE_MCP_OVERRIDE_ACCESS=true` skips access checks.
 */
export const runMcpStdio = async (): Promise<void> => {
  // MCP clients may start this command from another folder. Move to the Nextbase
  // project so findConfig() can find the config.
  const projectRoot = resolveProjectRoot(fileURLToPath(import.meta.url))
  if (projectRoot) {
    process.chdir(projectRoot)
  }

  loadEnv()
  const configPath = findConfig()
  const configModule = await import(pathToFileURL(configPath).toString())
  const config = (await (configModule.default ?? configModule)) as SanitizedConfig

  /**
   * stdout is only for MCP messages. The spec says the server must not write
   * logs there and may write them to stderr instead.
   *
   * The 2.0 client library recovers from stray stdout logs, but that behavior is not
   * guaranteed. Move Nextbase logs to stderr so Nextbase does not add invalid data
   * to stdout. Keep options from configurable loggers. Replace pre-built loggers
   * because their output cannot be redirected.
   *
   * @see https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#stdio
   */
  const loggerConfig: { logger?: Config['logger'] } = config
  if (
    loggerConfig.logger &&
    typeof loggerConfig.logger === 'object' &&
    'options' in loggerConfig.logger
  ) {
    loggerConfig.logger.destination = process.stderr
  } else {
    loggerConfig.logger = { destination: process.stderr, options: {} }
  }

  const nextbase = await getNextbase({ config, cron: false, disableOnInit: true })

  let pluginConfig: SanitizedMCPPluginConfig
  try {
    pluginConfig = getPluginConfig({ config: nextbase.config })
  } catch {
    // The command also works when mcpPlugin() is not in the Nextbase config.
    pluginConfig = sanitizeMCPConfig({ config: nextbase.config, pluginConfig: {} })

    const fallbackPlugin: Plugin = (config) => config
    Object.assign(fallbackPlugin, {
      slug: '@nextbasecms/plugin-mcp',
      sanitizedOptions: pluginConfig,
    })
    nextbase.config.plugins ??= []
    nextbase.config.plugins.push(fallbackPlugin)
  }

  const overrideAccessEnv = process.env.NEXTBASE_MCP_OVERRIDE_ACCESS
  let overrideAccess = false

  if (overrideAccessEnv === 'true') {
    overrideAccess = true
  } else if (overrideAccessEnv && overrideAccessEnv !== 'false') {
    throw new Error('NEXTBASE_MCP_OVERRIDE_ACCESS must be "true" or "false".')
  }

  if (overrideAccess && process.env.NODE_ENV !== 'development') {
    throw new Error('NEXTBASE_MCP_OVERRIDE_ACCESS is only available in development.')
  }

  const headers = new Headers()
  if (process.env.NEXTBASE_MCP_AUTHORIZATION) {
    headers.set('Authorization', process.env.NEXTBASE_MCP_AUTHORIZATION)
  }

  const req = await createNextbaseRequest({ nextbase, req: { headers } })
  req.nextbaseAPI = 'MCP' as const
  const authorizedMCP = await getAuthorizedMCP({ overrideAccess, req })

  const stdioServer = serveStdio(() => buildMcpServer({ authorizedMCP, pluginConfig, req }), {
    onerror: (err) => {
      // MCP messages use stdout, so write SDK errors to stderr.
      console.error('[nextbase-mcp] error serving MCP over stdio:', err)
    },
  })

  // Close the MCP server and Nextbase when the client disconnects or the process stops.
  let isShuttingDown = false
  const shutdown = async () => {
    if (isShuttingDown) {
      return
    }
    isShuttingDown = true

    try {
      await stdioServer.close()
    } catch (err) {
      console.error('[nextbase-mcp] error closing server:', err)
    }

    try {
      await nextbase.destroy()
    } catch (err) {
      console.error('[nextbase-mcp] error destroying nextbase:', err)
    }

    process.exit(0)
  }

  process.once('SIGINT', () => void shutdown())
  process.once('SIGTERM', () => void shutdown())
  process.stdin.once('close', () => void shutdown())
}
