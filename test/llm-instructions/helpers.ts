import type { Nextbase, NextbaseRequest } from 'nextbase'

import { buildEditorState } from '@nextbasecms/richtext-lexical'
import { instructionsCollectionSlug } from 'nextbase/shared'

import type { NextbaseLlmInstruction } from './nextbase-types.js'

import { devUser } from '../credentials.js'

export const additionalInstructions = buildEditorState<
  NextbaseLlmInstruction['additionalInstructions']
>({ text: 'Keep page summaries under 100 words.' })

export const saveAdditionalInstructions = async ({
  entitySlug,
  entityType,
  nextbase,
}: {
  entitySlug: string
  entityType: 'collection' | 'global'
  nextbase: Nextbase
}) => {
  const { user } = await nextbase.login({ collection: 'users', data: devUser })
  const doc = await findInstructions({ entitySlug, entityType, nextbase, user })

  return nextbase.update({
    id: doc.id,
    collection: instructionsCollectionSlug,
    data: { additionalInstructions },
    overrideAccess: false,
    user,
  })
}

export const findInstructions = async ({
  entitySlug,
  entityType,
  nextbase,
  user,
}: {
  entitySlug: string
  entityType: 'collection' | 'global'
  nextbase: Nextbase
  user: NextbaseRequest['user']
}) => {
  const doc = await nextbase.findByID({
    id: `${entityType}-${entitySlug}`,
    collection: instructionsCollectionSlug,
    overrideAccess: false,
    user,
  })

  return doc
}
