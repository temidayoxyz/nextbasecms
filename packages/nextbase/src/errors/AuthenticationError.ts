import type { TFunction } from '@nextbasecms/translations'

import { en } from '@nextbasecms/translations/languages/en'

import { httpStatus } from '../utilities/httpStatus.js'
import { APIError } from './APIError.js'

export class AuthenticationError extends APIError {
  constructor(t?: TFunction, loginWithUsername?: boolean) {
    super(
      t
        ? `${loginWithUsername ? t('error:usernameOrPasswordIncorrect') : t('error:emailOrPasswordIncorrect')}`
        : en.translations.error.emailOrPasswordIncorrect,
      httpStatus.UNAUTHORIZED,
    )
    this.name = 'AuthenticationError'
  }
}
