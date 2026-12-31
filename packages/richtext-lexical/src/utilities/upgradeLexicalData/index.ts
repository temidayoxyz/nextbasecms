import type { CollectionConfig, Field, GlobalConfig, Nextbase } from 'nextbase'

import { upgradeDocumentFieldsRecursively } from './upgradeDocumentFieldsRecursively.js'

/**
 * This goes through every single document in your nextbase app and re-saves it, if it has a lexical editor.
 * This way, the data is automatically converted to the new format, and that automatic conversion gets applied to every single document in your app.
 *
 * @param nextbase
 */
export async function upgradeLexicalData({ nextbase }: { nextbase: Nextbase }) {
  const collections = nextbase.config.collections

  const allLocales = nextbase.config.localization ? nextbase.config.localization.localeCodes : [null]

  const totalCollections = collections.length
  for (const locale of allLocales) {
    let curCollection = 0
    for (const collection of collections) {
      curCollection++
      await upgradeCollection({
        collection,
        cur: curCollection,
        locale,
        max: totalCollections,
        nextbase,
      })
    }
    for (const global of nextbase.config.globals) {
      await upgradeGlobal({
        global,
        locale,
        nextbase,
      })
    }
  }
}

async function upgradeGlobal({
  global,
  locale,
  nextbase,
}: {
  global: GlobalConfig
  locale: null | string
  nextbase: Nextbase
}) {
  console.log(`Lexical Upgrader: ${locale}: Upgrading global:`, global.slug)

  const document = await nextbase.findGlobal({
    slug: global.slug,
    depth: 0,
    locale: locale || undefined,
    overrideAccess: true,
  })

  const found = upgradeDocument({
    document,
    fields: global.fields,
    nextbase,
  })

  if (found) {
    await nextbase.updateGlobal({
      slug: global.slug,
      data: document,
      depth: 0,
      locale: locale || undefined,
      overrideAccess: true,
    })
  }
}

async function upgradeCollection({
  collection,
  cur,
  locale,
  max,
  nextbase,
}: {
  collection: CollectionConfig
  cur: number
  locale: null | string
  max: number
  nextbase: Nextbase
}) {
  console.log(
    `Lexical Upgrade: ${locale}: Upgrading collection:`,
    collection.slug,
    '(' + cur + '/' + max + ')',
  )

  const documentCount = (
    await nextbase.count({
      collection: collection.slug,
      locale: locale || undefined,
      overrideAccess: true,
    })
  ).totalDocs

  let page = 1
  let upgraded = 0

  while (upgraded < documentCount) {
    const documents = await nextbase.find({
      collection: collection.slug,
      depth: 0,
      locale: locale || undefined,
      overrideAccess: true,
      page,
      pagination: true,
    })

    for (const document of documents.docs) {
      upgraded++
      console.log(
        `Lexical Upgrade: ${locale}: Upgrading collection:`,
        collection.slug,
        '(' +
          cur +
          '/' +
          max +
          ') - Upgrading Document: ' +
          document.id +
          ' (' +
          upgraded +
          '/' +
          documentCount +
          ')',
      )
      const found = upgradeDocument({
        document,
        fields: collection.fields,
        nextbase,
      })

      if (found) {
        await nextbase.update({
          id: document.id,
          collection: collection.slug,
          data: document,
          depth: 0,
          locale: locale || undefined,
          overrideAccess: true,
        })
      }
    }
    page++
  }
}

function upgradeDocument({
  document,
  fields,
  nextbase,
}: {
  document: Record<string, unknown>
  fields: Field[]
  nextbase: Nextbase
}): boolean {
  return !!upgradeDocumentFieldsRecursively({
    data: document,
    fields,
    found: 0,
    nextbase,
  })
}
