import type { RequiredDataFromCollection } from 'nextbase'

import type { TextareaField } from '../../nextbase-types.js'

export const defaultText = 'default-text'
export const textareaFieldsSlug = 'textarea-fields'

export const textareaDoc: RequiredDataFromCollection<TextareaField> = {
  text: 'Seeded text document',
  localizedText: 'Localized text',
}

export const anotherTextareaDoc: RequiredDataFromCollection<TextareaField> = {
  text: 'Another text document',
}
