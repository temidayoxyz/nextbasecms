import type { NextbaseRequest } from '../types/index.js'
import type { InstructionTarget } from './shared.js'

import { instructionsCollectionSlug } from './shared.js'

/** Reads the same configured and saved instructions for MCP and CLI consumers. */
export const getLLMInstructions = async ({
  slug,
  type,
  overrideAccess = false,
  req,
}: {
  overrideAccess?: boolean
  req: NextbaseRequest
} & Pick<InstructionTarget, 'slug' | 'type'>): Promise<string> => {
  const target =
    type === 'collection'
      ? req.nextbase.collections[slug]?.config
      : req.nextbase.config.globals.find((global) => global.slug === slug)

  if (!target) {
    return ''
  }

  const collection = req.nextbase.collections[instructionsCollectionSlug]
  const configuredInstructions = target.llmInstructions ?? ''

  if (
    target.admin.hidden === true ||
    (type === 'collection' && slug === instructionsCollectionSlug) ||
    req.nextbase.config.llmInstructions === false ||
    !collection ||
    (!overrideAccess && !req.user)
  ) {
    return configuredInstructions
  }

  let additionalInstructions = ''

  try {
    const doc = await req.nextbase.findByID({
      id: `${type}-${slug}`,
      collection: instructionsCollectionSlug,
      depth: 0,
      disableErrors: true,
      overrideAccess,
      req,
    })
    const value = doc?.additionalInstructions

    if (typeof value === 'string') {
      additionalInstructions = value
    } else if (value) {
      const field = collection.config.flattenedFields.find(
        (field) => field.name === 'additionalInstructions',
      )

      if (field?.type === 'richText' && typeof field.editor !== 'function') {
        additionalInstructions = field.editor?.converters?.toMarkdown?.({ data: value }) ?? ''
      }
    }
  } catch (err) {
    req.nextbase.logger.error({
      err,
      msg: `Failed to read LLM instructions for ${type} "${slug}".`,
    })

    return configuredInstructions
  }

  return [configuredInstructions, additionalInstructions].filter(Boolean).join('\n\n')
}
