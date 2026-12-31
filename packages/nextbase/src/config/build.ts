import type { Config, SanitizedConfig } from './types.js'

import { validateTransformers } from '../uploads/transformers/validateTransformers.js'
import { assertNoLegacySharpConfig } from './assertNoLegacySharpConfig.js'
import { resolvePluginOrder } from './resolvePluginOrder.js'
import { sanitizeConfig } from './sanitize.js'

/**
 * @description Builds and validates Nextbase configuration
 * @param config Nextbase Config
 * @returns Built and sanitized Nextbase Config
 */
export async function buildConfig(config: Config): Promise<SanitizedConfig> {
  if (Array.isArray(config.plugins)) {
    const sorted = resolvePluginOrder({ plugins: config.plugins })

    for (const plugin of sorted) {
      config = await plugin(config)
    }
  }

  // Runs after plugins so removed Sharp settings a plugin adds are caught too.
  assertNoLegacySharpConfig({ config })

  if (Array.isArray(config.upload?.transformers) && config.upload.transformers.length > 0) {
    validateTransformers({ transformers: config.upload.transformers })

    for (const transformer of config.upload.transformers) {
      if (typeof transformer.init === 'function') {
        config = await transformer.init(config)
      }
    }

    if (Array.isArray(config.upload?.transformers) && config.upload.transformers.length > 0) {
      validateTransformers({ transformers: config.upload.transformers })
    }
  }

  if (Array.isArray(config.storage)) {
    for (const adapter of config.storage) {
      if (typeof adapter?.init !== 'function') {
        throw new Error(
          `storage contains an invalid entry: expected an object with an \`init\` function. ` +
            `Ensure you are passing the result of a storage adapter factory (e.g. s3Storage({…})) ` +
            `to \`storage\`, not to \`plugins\`.`,
        )
      }
      config = await adapter.init(config)
    }
  }

  return sanitizeConfig(config)
}
