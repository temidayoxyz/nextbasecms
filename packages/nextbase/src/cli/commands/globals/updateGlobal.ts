import { updateGlobalLocalInputSchema } from '../../../globals/operations/inputSchemas.js'
import { createNextbaseRequest } from '../../../utilities/createNextbaseRequest.js'
import { defineCLICommand } from '../../defineCLICommand.js'
import { parseBoolean, parseFallbackLocale, parseJSON } from '../data/input.js'
import {
  getGlobalValidationResult,
  prepareGlobalData,
  printJSON,
  stripGlobalVirtualFields,
  validateGlobalData,
} from '../data/utilities.js'

export const createUpdateGlobalCommand = defineCLICommand({
  cli: {
    data: { flags: '--data <json|@file>', parse: parseJSON },
    fallbackLocale: { flags: '--fallback-locale <locale|false>', parse: parseFallbackLocale },
    overrideAccess: { flags: '--override-access <true|false>', parse: parseBoolean },
    populate: { flags: '--populate <json|@file>', parse: parseJSON },
    select: { flags: '--select <json|@file>', parse: parseJSON },
  },
  description: 'Update a local global.',
  handler: async ({ args, getNextbase, isJSON }) => {
    const nextbase = await getNextbase()
    const slug = args.slug
    const inputData = stripGlobalVirtualFields({ slug, data: args.data, nextbase })
    const req = await createNextbaseRequest({ nextbase })
    let result

    try {
      validateGlobalData({ slug, data: inputData, req })

      result = await nextbase.updateGlobal({
        slug,
        data: prepareGlobalData({ slug, data: inputData, nextbase }),
        depth: args.depth,
        draft: args.draft,
        fallbackLocale: args.fallbackLocale,
        locale: args.locale,
        overrideAccess: args.overrideAccess,
        overrideLock: args.overrideLock,
        populate: args.populate,
        publishAllLocales: args.publishAllLocales,
        select: args.select,
        showHiddenFields: args.showHiddenFields,
        unpublishAllLocales: args.unpublishAllLocales,
      })
    } catch (error) {
      const validation = getGlobalValidationResult({ slug, error, req })

      if (!validation) {
        throw error
      }

      if (!isJSON) {
        printJSON(validation)
      }

      return { exitCode: 1, result: validation }
    }

    if (!isJSON) {
      printJSON(result)
    }

    return { result }
  },
  helpGroup: 'Data commands',
  input: updateGlobalLocalInputSchema,
})
