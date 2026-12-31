import type { GlobalConfig } from 'nextbase'

import { hiddenGlobalSlug } from '../slugs.js'

export const HiddenSettings: GlobalConfig = {
  slug: hiddenGlobalSlug,
  admin: { hidden: true },
  fields: [],
  llmInstructions: 'Preserve hidden settings.',
}
