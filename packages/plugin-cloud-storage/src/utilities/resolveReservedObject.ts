import type { ReservedObject } from 'nextbase'

import { toReservedObject } from 'nextbase/internal'

import { resolveSignedURLKey } from './resolveSignedURLKey.js'

/**
 * Reserves the object an upload session writes to. It is keyed the same way as a single client
 * upload, so a segmented upload claims the same filename and storage path.
 */
export const resolveReservedObject = async (
  args: Omit<Parameters<typeof resolveSignedURLKey>[0], 'adapterData'>,
): Promise<ReservedObject> => toReservedObject(await resolveSignedURLKey(args))
