import { createNextbaseRequest, type Nextbase, type NextbaseRequest, type TypedLocale } from 'nextbase'

import type { HTMLPopulateFn } from '../lexicalToHtml/async/types.js'

import { populate } from '../../../populateGraphQL/populate.js'

export const getNextbasePopulateFn: (
  args: {
    currentDepth: number
    depth: number
    draft?: boolean
    locale?: TypedLocale

    overrideAccess?: boolean
    showHiddenFields?: boolean
  } & (
    | {
        /**
         * This nextbase property will only be used if req is undefined. If localization is enabled, you must pass `req` instead.
         */
        nextbase: Nextbase
        /**
         * When the converter is called, req CAN be passed in depending on where it's run.
         * If this is undefined and config is passed through, lexical will create a new req object for you.
         */
        req?: never
      }
    | {
        /**
         * This nextbase property will only be used if req is undefined. If localization is enabled, you must pass `req` instead.
         */
        nextbase?: never
        /**
         * When the converter is called, req CAN be passed in depending on where it's run.
         * If this is undefined and config is passed through, lexical will create a new req object for you.
         */
        req: NextbaseRequest
      }
  ),
) => Promise<HTMLPopulateFn> = async ({
  currentDepth,
  depth,
  draft,
  overrideAccess,
  nextbase,
  req,
  showHiddenFields,
}) => {
  let reqToUse: NextbaseRequest | undefined = req
  if (req === undefined && nextbase) {
    reqToUse = await createNextbaseRequest({ nextbase })
  }

  if (!reqToUse) {
    throw new Error('No req or nextbase provided')
  }

  const populateFn: HTMLPopulateFn = async ({ id, collectionSlug, select }) => {
    const dataContainer: {
      value?: any
    } = {}

    await populate({
      id,
      collectionSlug,
      currentDepth,
      data: dataContainer,
      depth,
      draft: draft ?? false,
      key: 'value',
      overrideAccess: overrideAccess ?? true,
      req: reqToUse,
      select,
      showHiddenFields: showHiddenFields ?? false,
    })

    return dataContainer.value
  }

  return populateFn
}
