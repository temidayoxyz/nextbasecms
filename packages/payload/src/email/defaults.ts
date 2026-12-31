import type { InitializedEmailAdapter } from './types.js'

export const emailDefaults: Pick<
  InitializedEmailAdapter,
  'defaultFromAddress' | 'defaultFromName'
> = {
  defaultFromAddress: 'no-reply@example.com',
  defaultFromName: 'Nextbase CMS',
}
