import type { SanitizedConfig } from 'nextbase'

process.env.NEXTBASE_TEST_CONFIG_IMPORTED = 'true'

export default Promise.resolve({} as SanitizedConfig)
