import type { TFunction } from '@nextbasecms/translations'

import { en } from '@nextbasecms/translations/languages/en'

import { httpStatus } from '../utilities/httpStatus.js'
import { APIError } from './APIError.js'

export class NotFound extends APIError {
  constructor(t?: TFunction) {
    super(t ? t('general:notFound') : en.translations.general.notFound, httpStatus.NOT_FOUND)
    this.name = 'NotFound'
  }
}
