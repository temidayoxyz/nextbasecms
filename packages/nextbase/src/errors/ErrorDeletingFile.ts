import type { TFunction } from '@nextbasecms/translations'

import { en } from '@nextbasecms/translations/languages/en'

import { httpStatus } from '../utilities/httpStatus.js'
import { APIError } from './APIError.js'

export class ErrorDeletingFile extends APIError {
  constructor(t?: TFunction) {
    super(
      t ? t('error:deletingFile') : en.translations.error.deletingFile,
      httpStatus.INTERNAL_SERVER_ERROR,
    )
    this.name = 'ErrorDeletingFile'
  }
}
