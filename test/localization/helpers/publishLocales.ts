import type { Nextbase } from 'nextbase'

import type { AllFieldsLocalized } from '../nextbase-types.js'

import {
  allFieldsLocalizedSlug,
  defaultLocale,
  englishTitle,
  localizedStatusSharedGlobalSlug,
  spanishLocale,
  spanishTitle,
} from '../shared.js'

export async function publishSharedCollectionLocales({
  data = {},
  nextbase,
}: {
  data?: Partial<AllFieldsLocalized>
  nextbase: Nextbase
}) {
  const doc = await nextbase.create({
    collection: allFieldsLocalizedSlug,
    data: {
      nonLocalizedGroup: { nonLocalizedText: 'shared published' },
      text: 'english published',
      ...data,
      _status: 'published',
    },
    locale: defaultLocale,
    overrideAccess: true,
  })

  await nextbase.update({
    id: doc.id,
    collection: allFieldsLocalizedSlug,
    data: { _status: 'published', text: 'spanish published' },
    locale: spanishLocale,
    overrideAccess: true,
  })

  return doc
}

export async function publishSharedGlobalLocales({ nextbase }: { nextbase: Nextbase }) {
  for (const [locale, localizedText] of [
    [defaultLocale, englishTitle],
    [spanishLocale, spanishTitle],
  ] as const) {
    await nextbase.updateGlobal({
      slug: localizedStatusSharedGlobalSlug,
      data: { _status: 'published', localizedText, sharedText: 'shared published' },
      locale,
      overrideAccess: true,
    })
  }
}
