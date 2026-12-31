import type { GlobalSlug, Nextbase, RequestContext, TypedLocale, User } from '../../../index.js'
import type { NextbaseRequest, PopulateType } from '../../../types/index.js'
import type { SharedLocalAPIOptions } from '../../../types/operations.js'
import type { CreateNextbaseRequestArgs } from '../../../utilities/createNextbaseRequest.js'
import type { DataFromGlobalSlug } from '../../config/types.js'

import { APIError } from '../../../errors/index.js'
import { createNextbaseRequest } from '../../../utilities/createNextbaseRequest.js'
import { restoreVersionOperation } from '../restoreVersion.js'

export type Options<TSlug extends GlobalSlug> = {
  /**
   * [Context](/docs/hooks/context), which will then be passed to `context` and `req.context`,
   * which can be read by hooks. Useful if you want to pass additional information to the hooks which
   * shouldn't be necessarily part of the document, for example a `triggerBeforeChange` option which can be read by the BeforeChange hook
   * to determine if it should run or not.
   */
  context?: RequestContext
  /**
   * [Control auto-population](/docs/queries/depth) of nested relationship and upload fields.
   */
  depth?: number
  /**
   * Specify a [fallback locale](/docs/configuration/localization) to use for any returned documents.
   */
  fallbackLocale?: false | TypedLocale
  /**
   * The ID of the version to restore.
   */
  id: string
  /**
   * Specify [locale](/docs/configuration/localization) for any returned documents.
   */
  locale?: TypedLocale
  /**
   * Specify [populate](/docs/queries/select#populate) to control which fields to include to the result from populated documents.
   */
  populate?: PopulateType
  /**
   * The `NextbaseRequest` object. You can pass it to thread the current [transaction](/docs/database/transactions), user and locale to the operation.
   * Recommended to pass when using the Local API from hooks, as usually you want to execute the operation within the current transaction.
   */
  req?: Partial<NextbaseRequest>
  /**
   * Opt-in to receiving hidden fields. By default, they are hidden from returned documents in accordance to your config.
   * @default false
   */
  showHiddenFields?: boolean
  /**
   * the Global slug to operate against.
   */
  slug: TSlug
  /**
   * If you set `overrideAccess` to `false`, you can pass a user to use against the access control checks.
   */
  user?: null | User
} & Pick<SharedLocalAPIOptions, 'overrideAccess'>

export async function restoreGlobalVersionLocal<TSlug extends GlobalSlug>(
  nextbase: Nextbase,
  options: Options<TSlug>,
): Promise<DataFromGlobalSlug<TSlug>> {
  const {
    id,
    slug: globalSlug,
    depth,
    overrideAccess = false,
    populate,
    showHiddenFields,
  } = options

  const globalConfig = nextbase.globals.config.find((config) => config.slug === globalSlug)

  if (!globalConfig) {
    throw new APIError(`The global with slug ${String(globalSlug)} can't be found.`)
  }

  return restoreVersionOperation({
    id,
    depth,
    globalConfig,
    overrideAccess,
    populate,
    req: await createNextbaseRequest({
      ...(options as Omit<CreateNextbaseRequestArgs, 'nextbase'>),
      nextbase,
    }),
    showHiddenFields,
  })
}
