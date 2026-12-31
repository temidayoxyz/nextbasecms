import type { Nextbase } from 'nextbase'

import { getPluginConfig } from './getPluginConfig.js'

/**
 * Get the logger for the MCP plugin. Child of the main Nextbase logger, prefixed with `[plugin-mcp]`
 * and tagged with a structured `plugin: 'mcp'` field. When `verboseLogs` is off, info/debug calls
 * are silenced; warn/error still surface so operators don't lose error signal.
 */
export const getLogger: (args: { nextbase: Nextbase }) => Nextbase['logger'] = ({ nextbase }) => {
  const pluginConfig = getPluginConfig({ config: nextbase.config })

  const useVerboseLogs = pluginConfig?.mcp?.verboseLogs ?? false

  const logger = nextbase.logger.child({ plugin: 'mcp' }, { msgPrefix: '[plugin-mcp] ' })

  if (!useVerboseLogs) {
    logger.level = 'warn'
  }

  return logger
}
