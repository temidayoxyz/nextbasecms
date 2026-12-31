import { findVersionsLocalInputSchema } from '../../../collections/operations/inputSchemas.js'
import { defineCLICommand } from '../../defineCLICommand.js'
import { parseBoolean, parseFallbackLocale, parseJSON, parseSort } from '../data/input.js'
import { getReadOptions, printJSON } from '../data/utilities.js'

export const createFindVersionsCommand = defineCLICommand({
  cli: {
    fallbackLocale: { flags: '--fallback-locale <locale|false>', parse: parseFallbackLocale },
    overrideAccess: { flags: '--override-access <true|false>', parse: parseBoolean },
    populate: { flags: '--populate <json|@file>', parse: parseJSON },
    select: { flags: '--select <json|@file>', parse: parseJSON },
    sort: { flags: '--sort <field>', parse: parseSort },
    where: { flags: '--where <json|@file>', parse: parseJSON },
  },
  description: 'Find document versions in a local collection.',
  handler: async ({ args, getNextbase, isJSON }) => {
    const nextbase = await getNextbase()
    const result = await nextbase.findVersions({
      collection: args.slug,
      ...getReadOptions(args),
      draft: args.draft,
      limit: args.limit,
      page: args.page,
      pagination: args.pagination,
      sort: args.sort,
      trash: args.trash,
      where: args.where,
    })

    if (!isJSON) {
      printJSON(result)
    }

    return { result }
  },
  helpGroup: 'Data commands',
  input: findVersionsLocalInputSchema,
})
