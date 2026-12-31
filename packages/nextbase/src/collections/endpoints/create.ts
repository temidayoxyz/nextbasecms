import { getTranslation } from '@nextbasecms/translations'

import type { NextbaseHandler } from '../../config/types.js'

import { getRequestCollection } from '../../utilities/getRequestEntity.js'
import { headersWithCors } from '../../utilities/headersWithCors.js'
import { httpStatus } from '../../utilities/httpStatus.js'
import { parseParams } from '../../utilities/parseParams/index.js'
import { createOperation } from '../operations/create.js'

export const createHandler: NextbaseHandler = async (req) => {
  const collection = getRequestCollection(req)

  const { autosave, depth, draft, populate, publishAllLocales, select } = parseParams(req.query)

  const doc = await createOperation({
    autosave,
    collection,
    data: req.data!,
    depth,
    draft,
    populate,
    publishAllLocales,
    req,
    select,
  })

  return Response.json(
    {
      doc,
      message: req.t('general:successfullyCreated', {
        label: getTranslation(collection.config.labels.singular, req.i18n),
      }),
    },
    {
      headers: headersWithCors({
        headers: new Headers(),
        req,
      }),
      status: httpStatus.CREATED,
    },
  )
}
