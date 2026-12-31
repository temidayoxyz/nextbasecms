import type { SanitizedConfig } from 'nextbase'

import { type SanitizedServerEditorConfig } from '../index.js'
import { defaultEditorConfig } from '../lexical/config/server/default.js'
import { sanitizeServerEditorConfig } from '../lexical/config/server/sanitize.js'

const lexicalGlobal = globalThis as {
  _nextbase_lexical_defaultSanitizedServerEditorConfig?: SanitizedServerEditorConfig
} & typeof globalThis

export const getDefaultSanitizedEditorConfig = ({
  config,
  parentIsLocalized,
}: {
  config: SanitizedConfig
  parentIsLocalized: boolean
}): SanitizedServerEditorConfig => {
  return (lexicalGlobal._nextbase_lexical_defaultSanitizedServerEditorConfig ??=
    sanitizeServerEditorConfig(defaultEditorConfig, config, parentIsLocalized))
}
