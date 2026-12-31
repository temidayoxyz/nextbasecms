import type { FormState, OnUploadProgress } from 'nextbase'

import { serialize } from 'object-to-formdata'
import { getDataFromFormState, uploadRequiresServerValidation } from 'nextbase/shared'

import type { UploadHandlersContext } from '../../../providers/UploadHandlers/index.js'

export async function createFormData(
  formState: FormState = {},
  overrides: Record<string, any> = {},
  uploadHandler: ReturnType<UploadHandlersContext['getUploadHandler']>,
  allowRestrictedFileTypes?: boolean,
  onUploadProgress?: OnUploadProgress,
) {
  const data = getDataFromFormState(formState, true)
  let file = data?.file

  if (file) {
    delete data.file
  }

  if (
    file &&
    typeof uploadHandler === 'function' &&
    !uploadRequiresServerValidation({
      allowRestrictedFileTypes,
      filename: file.name,
      mimeType: file.type,
    })
  ) {
    file = JSON.stringify(
      await uploadHandler({
        docPrefix: typeof data?.prefix === 'string' ? data.prefix : undefined,
        file,
        onProgress: onUploadProgress,
      }),
    )
  }

  const dataWithOverrides = {
    ...data,
    ...overrides,
  }

  const dataToSerialize = {
    _nextbase: JSON.stringify(dataWithOverrides),
    file,
  }

  return serialize(dataToSerialize, { indices: true, nullsAsUndefineds: false })
}
