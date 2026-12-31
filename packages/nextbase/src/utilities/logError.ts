import type pino from 'pino'

import type { Nextbase } from '../types/index.js'

export const logError = ({ err, nextbase }: { err: unknown; nextbase: Nextbase }): void => {
  let level: false | pino.Level = 'error'

  if (err && typeof err === 'object' && 'name' in err && typeof err.name === 'string') {
    const configuredLevel =
      nextbase.config.loggingLevels[err.name as keyof typeof nextbase.config.loggingLevels]

    if (configuredLevel !== undefined) {
      level = configuredLevel
    }
  }

  if (level) {
    const logObject: { err?: unknown; msg?: unknown } = {}

    if (level === 'info') {
      logObject.msg = typeof err === 'object' && 'message' in err! ? err.message : 'Error'
    } else {
      logObject.err = err
    }

    nextbase.logger[level](logObject)
  }
}
