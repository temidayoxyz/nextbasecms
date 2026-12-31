import type { MongooseAdapter } from '@nextbasecms/db-mongodb'
import type { Nextbase } from 'nextbase'

import { expect } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { accessJoinArticlesSlug, accessJoinNotesSlug, accessJoinParentsSlug } from './shared.js'

test.suite('Polymorphic join pagination', { config: './config.ts', db: 'mongo' }, () => {
  test('should return each document once when multiple pages share a sort value', async ({
    nextbase,
  }) => {
    const { parentID } = await createJoinedDocuments({ nextbase })

    const notes = await createChildren({
      collection: accessJoinNotesSlug,
      parentID,
      nextbase,
      titles: Array<string>(24).fill('Accessibility'),
    })

    const articles = await createChildren({
      collection: accessJoinArticlesSlug,
      parentID,
      nextbase,
      titles: Array<string>(24).fill('Accessibility'),
    })

    const documents = []

    for (let page = 1; page <= 5; page++) {
      const children = await findJoinedPage({ count: true, limit: 10, page, parentID, nextbase })

      documents.push(
        ...(children?.docs ?? []).map(({ relationTo, value }) => ({ relationTo, value })),
      )
    }

    const identity = ({ relationTo, value }: { relationTo: string; value: number | string }) =>
      `${relationTo}:${value}`

    expect(documents.map(identity).sort()).toEqual([...articles, ...notes].map(identity).sort())

    if ((nextbase.db as unknown as MongooseAdapter).useJoinAggregations) {
      expect(String(notes.at(-1)?.value) < String(articles[0]?.value)).toBe(true)
      expect(documents).toEqual([...articles, ...notes])
    }
  })

  for (const useJoinAggregations of [true, false]) {
    for (const count of [true, false]) {
      test.describe(`aggregations=${useJoinAggregations}, count=${count}`, () => {
        let originalUseJoinAggregations: boolean

        test.beforeEach(({ nextbase }) => {
          const adapter = nextbase.db as unknown as MongooseAdapter

          originalUseJoinAggregations = adapter.useJoinAggregations
          adapter.useJoinAggregations = useJoinAggregations
        })

        test.afterEach(({ nextbase }) => {
          const adapter = nextbase.db as unknown as MongooseAdapter

          adapter.useJoinAggregations = originalUseJoinAggregations
        })

        test('should detect another page when only one target has results', async ({ nextbase }) => {
          const { parentID, articles } = await createJoinedDocuments({
            nextbase,
            articles: ['Accessibility', 'Community', 'Events'],
          })
          const children = await findJoinedPage({ nextbase, parentID, page: 1, limit: 2, count })

          expect(children).toMatchObject({
            docs: [articles[0], articles[1]],
            hasNextPage: true,
          })
          expect(children?.totalDocs).toBe(count ? 3 : undefined)
        })

        test('should stop on an exactly full final mixed page', async ({ nextbase }) => {
          const { parentID, articles, notes } = await createJoinedDocuments({
            nextbase,
            articles: ['Accessibility', 'Events'],
            notes: ['Community', 'Governance'],
          })
          const children = await findJoinedPage({ nextbase, parentID, page: 2, limit: 2, count })

          expect(children).toMatchObject({
            docs: [articles[1], notes[1]],
            hasNextPage: false,
          })
          expect(children?.totalDocs).toBe(count ? 4 : undefined)
        })

        test('should detect another page after a mixed second page', async ({ nextbase }) => {
          const { parentID, articles, notes } = await createJoinedDocuments({
            nextbase,
            articles: ['Accessibility', 'Events', 'Membership'],
            notes: ['Community', 'Governance'],
          })
          const children = await findJoinedPage({ nextbase, parentID, page: 2, limit: 2, count })

          expect(children).toMatchObject({
            docs: [articles[1], notes[1]],
            hasNextPage: true,
          })
          expect(children?.totalDocs).toBe(count ? 5 : undefined)
        })

        test('should report counts and next pages separately for each parent', async ({
          nextbase,
        }) => {
          const smaller = await createJoinedDocuments({ nextbase, notes: ['Membership'] })
          const larger = await createJoinedDocuments({
            nextbase,
            articles: ['Accessibility', 'Events'],
            notes: ['Community'],
          })
          const empty = await createJoinedDocuments({ nextbase })

          const { docs } = await nextbase.find({
            collection: accessJoinParentsSlug,
            depth: 0,
            joins: { children: { count, limit: 2, sort: 'title' } },
            overrideAccess: true,
            where: { id: { in: [smaller.parentID, larger.parentID, empty.parentID] } },
          })

          const smallerChildren = docs.find(({ id }) => id === smaller.parentID)?.children
          const largerChildren = docs.find(({ id }) => id === larger.parentID)?.children
          const emptyChildren = docs.find(({ id }) => id === empty.parentID)?.children

          expect(smallerChildren).toMatchObject({
            docs: smaller.notes,
            hasNextPage: false,
          })
          expect(smallerChildren?.totalDocs).toBe(count ? 1 : undefined)
          expect(largerChildren).toMatchObject({
            docs: [larger.articles[0], larger.notes[0]],
            hasNextPage: true,
          })
          expect(largerChildren?.totalDocs).toBe(count ? 3 : undefined)
          expect(emptyChildren).toMatchObject({ docs: [], hasNextPage: false })
          expect(emptyChildren?.totalDocs).toBe(count ? 0 : undefined)
        })

        test('should return an empty page past the mixed results', async ({ nextbase }) => {
          const { parentID } = await createJoinedDocuments({
            nextbase,
            articles: ['Accessibility', 'Events'],
            notes: ['Community'],
          })
          const children = await findJoinedPage({ nextbase, parentID, page: 3, limit: 2, count })

          expect(children).toMatchObject({
            docs: [],
            hasNextPage: false,
          })
          expect(children?.totalDocs).toBe(count ? 3 : undefined)
        })

        test('should return empty results without another page', async ({ nextbase }) => {
          const { parentID } = await createJoinedDocuments({
            nextbase,
          })
          const children = await findJoinedPage({ nextbase, parentID, page: 1, limit: 2, count })

          expect(children).toMatchObject({
            docs: [],
            hasNextPage: false,
          })
          expect(children?.totalDocs).toBe(count ? 0 : undefined)
        })

        test('should return all mixed results with an unlimited join', async ({ nextbase }) => {
          const { parentID, articles, notes } = await createJoinedDocuments({
            nextbase,
            articles: ['Accessibility', 'Events'],
            notes: ['Community'],
          })
          const children = await findJoinedPage({ nextbase, parentID, page: 2, limit: 0, count })

          expect(children).toMatchObject({
            docs: [articles[0], notes[0], articles[1]],
            hasNextPage: false,
          })
          expect(children?.totalDocs).toBe(count ? 3 : undefined)
        })
      })
    }
  }
})

async function createJoinedDocuments({
  nextbase,
  articles = [],
  notes = [],
}: {
  articles?: string[]
  notes?: string[]
  nextbase: Nextbase
}) {
  const parent = await nextbase.create({
    collection: accessJoinParentsSlug,
    data: {},
    depth: 0,
    overrideAccess: true,
  })
  const createdArticles = await createChildren({
    nextbase,
    parentID: parent.id,
    collection: accessJoinArticlesSlug,
    titles: articles,
  })
  const createdNotes = await createChildren({
    nextbase,
    parentID: parent.id,
    collection: accessJoinNotesSlug,
    titles: notes,
  })

  return { parentID: parent.id, articles: createdArticles, notes: createdNotes }
}

async function createChildren({
  nextbase,
  parentID,
  collection,
  titles,
}: {
  collection: typeof accessJoinArticlesSlug | typeof accessJoinNotesSlug
  parentID: number | string
  nextbase: Nextbase
  titles: string[]
}) {
  const references = []

  for (const title of titles) {
    const child = await nextbase.create({
      collection,
      data: { parent: parentID, title },
      depth: 0,
      overrideAccess: true,
    })

    references.push({ relationTo: collection, value: child.id })
  }

  return references
}

async function findJoinedPage({
  nextbase,
  parentID,
  page,
  limit,
  count,
}: {
  count: boolean
  limit: number
  page: number
  parentID: number | string
  nextbase: Nextbase
}) {
  const result = await nextbase.findByID({
    collection: accessJoinParentsSlug,
    id: parentID,
    depth: 0,
    overrideAccess: true,
    joins: { children: { count, limit, page, sort: 'title' } },
  })

  return result.children
}
