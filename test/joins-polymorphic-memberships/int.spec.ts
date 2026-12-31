import { expect } from 'vitest'

import { isMongo, test } from '../__helpers/int/vitest.js'
import {
  articlesSlug,
  draftArticlesSlug,
  mediaArticlesSlug,
  mediaNotesSlug,
  mediaSlug,
  notesSlug,
  sectionArticlesSlug,
  topicsSlug,
} from './collections/index.js'

test.suite('Joins through relationships and uploads', { config: './config.ts' }, () => {
  test.options(
    'should respect read access for a regular join when reading a draft',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Featured' },
        overrideAccess: true,
      })
      const visibleArticle = await nextbase.create({
        collection: articlesSlug,
        data: { title: 'Visible', published: true, topics: [topic.id] },
        overrideAccess: true,
      })

      await nextbase.create({
        collection: articlesSlug,
        data: { title: 'Hidden', published: false, topics: [topic.id] },
        overrideAccess: true,
      })

      const draft = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        draft: true,
        joins: { articles: { count: true } },
        overrideAccess: false,
      })

      expect(draft.articles).toMatchObject({
        docs: [visibleArticle.id],
        totalDocs: 1,
      })
    },
  )

  test.options(
    'should join through single and hasMany upload fields',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const data = Buffer.from('join fixture')
      const media = await nextbase.create({
        collection: mediaSlug,
        data: {},
        file: { name: 'fixture.txt', data, mimetype: 'text/plain', size: data.length },
        overrideAccess: true,
      })
      const article = await nextbase.create({
        collection: mediaArticlesSlug,
        data: { title: 'Article', media: [media.id] },
        overrideAccess: true,
      })
      const note = await nextbase.create({
        collection: mediaNotesSlug,
        data: { title: 'Note', media: media.id },
        overrideAccess: true,
      })

      const result = await nextbase.findByID({
        id: media.id,
        collection: mediaSlug,
        depth: 0,
        joins: { members: { count: true, sort: 'title' } },
        overrideAccess: false,
      })

      expect(result.members).toMatchObject({
        docs: [
          { relationTo: mediaArticlesSlug, value: article.id },
          { relationTo: mediaNotesSlug, value: note.id },
        ],
        totalDocs: 2,
      })
    },
  )

  test.options(
    'should preserve percent signs in relationship field names',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Archived' },
        overrideAccess: true,
      })
      const matchingArticle = await nextbase.create({
        collection: sectionArticlesSlug,
        data: { title: 'Matching', 'topics%archived': [topic.id] },
        overrideAccess: true,
      })

      await nextbase.create({
        collection: sectionArticlesSlug,
        data: { title: 'Other field', topicsXarchived: [topic.id] },
        overrideAccess: true,
      })

      const result = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        joins: { percentMembers: { count: true } },
        overrideAccess: false,
      })

      expect(result.percentMembers).toMatchObject({
        docs: [{ relationTo: sectionArticlesSlug, value: matchingArticle.id }],
        totalDocs: 1,
      })
    },
  )

  test.options(
    'should match array relationship field names case-sensitively',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Featured' },
        overrideAccess: true,
      })
      const matchingArticle = await nextbase.create({
        collection: sectionArticlesSlug,
        data: { title: 'Matching', related_sections: [{ topics: [topic.id] }] },
        overrideAccess: true,
      })

      await nextbase.create({
        collection: sectionArticlesSlug,
        data: { title: 'Other case', related_sections: [{ Topics: [topic.id] }] },
        overrideAccess: true,
      })

      const result = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        joins: { sectionMembers: { count: true } },
        overrideAccess: false,
      })

      expect(result.sectionMembers).toMatchObject({
        docs: [{ relationTo: sectionArticlesSlug, value: matchingArticle.id }],
        totalDocs: 1,
      })
    },
  )

  test.options(
    'should preserve percent signs inside array relationship field names',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Archived' },
        overrideAccess: true,
      })
      const matchingArticle = await nextbase.create({
        collection: sectionArticlesSlug,
        data: { title: 'Matching', related_sections: [{ 'topics%archived': [topic.id] }] },
        overrideAccess: true,
      })

      await nextbase.create({
        collection: sectionArticlesSlug,
        data: { title: 'Other field', related_sections: [{ topicsXarchived: [topic.id] }] },
        overrideAccess: true,
      })

      const result = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        joins: { sectionPercentMembers: { count: true } },
        overrideAccess: false,
      })

      expect(result.sectionPercentMembers).toMatchObject({
        docs: [{ relationTo: sectionArticlesSlug, value: matchingArticle.id }],
        totalDocs: 1,
      })
    },
  )

  test.options(
    'should join through a localized group array for the requested locale',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Featured' },
        overrideAccess: true,
      })
      const article = await nextbase.create({
        collection: sectionArticlesSlug,
        data: { title: 'Matching', details: { sections: [{ topic: topic.id }] } },
        locale: 'en',
        overrideAccess: true,
      })
      const spanishArticle = await nextbase.create({
        collection: sectionArticlesSlug,
        data: { title: 'Spanish', details: { sections: [{ topic: topic.id }] } },
        locale: 'es',
        overrideAccess: true,
      })

      const english = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        joins: { localizedSectionMembers: { count: true } },
        locale: 'en',
        overrideAccess: false,
      })
      const spanish = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        joins: { localizedSectionMembers: { count: true } },
        locale: 'es',
        overrideAccess: false,
      })

      expect(english.localizedSectionMembers).toMatchObject({
        docs: [{ relationTo: sectionArticlesSlug, value: article.id }],
        totalDocs: 1,
      })
      expect(spanish.localizedSectionMembers).toMatchObject({
        docs: [{ relationTo: sectionArticlesSlug, value: spanishArticle.id }],
        totalDocs: 1,
      })
    },
  )

  test.options(
    'should join on a single relationship inside an array',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Featured' },
        overrideAccess: true,
      })
      const matchingArticle = await nextbase.create({
        collection: sectionArticlesSlug,
        data: {
          title: 'Matching',
          related_sections: [{ primaryTopic: topic.id }, { primaryTopic: topic.id }],
        },
        overrideAccess: true,
      })
      const otherTopic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Other' },
        overrideAccess: true,
      })

      await nextbase.create({
        collection: sectionArticlesSlug,
        data: { title: 'Unrelated', related_sections: [{ primaryTopic: otherTopic.id }] },
        overrideAccess: true,
      })

      const result = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        joins: { primarySectionMembers: { count: true } },
        overrideAccess: false,
      })

      expect(result.primarySectionMembers).toMatchObject({
        docs: [{ relationTo: sectionArticlesSlug, value: matchingArticle.id }],
        totalDocs: 1,
      })
    },
  )

  test.options(
    'should match nested array relationships without treating underscores as wildcards',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Featured' },
        overrideAccess: true,
      })
      const otherTopic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Other' },
        overrideAccess: true,
      })
      const matchingArticle = await nextbase.create({
        collection: sectionArticlesSlug,
        data: {
          title: 'Matching',
          related_sections: [{ topics: [topic.id] }, { topics: [topic.id] }],
        },
        overrideAccess: true,
      })

      await nextbase.create({
        collection: sectionArticlesSlug,
        data: {
          title: 'Other path',
          related_sections: [{ nested: [{ topics: [topic.id] }], topics: [otherTopic.id] }],
          relatedXsections: [{ topics: [topic.id] }],
        },
        overrideAccess: true,
      })

      const result = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        joins: { sectionMembers: { count: true } },
        overrideAccess: false,
      })

      expect(result.sectionMembers).toMatchObject({
        docs: [{ relationTo: sectionArticlesSlug, value: matchingArticle.id }],
        totalDocs: 1,
      })
    },
  )

  test.options(
    'should match hasMany members by document ID when reading a draft version',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const unrelated = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Unrelated' },
        overrideAccess: true,
      })

      await nextbase.update({
        id: unrelated.id,
        collection: topicsSlug,
        data: { title: 'Updated unrelated' },
        draft: true,
        overrideAccess: true,
      })

      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Featured' },
        overrideAccess: true,
      })
      const article = await nextbase.create({
        collection: articlesSlug,
        data: { title: 'Visible member', published: true, topics: [topic.id] },
        overrideAccess: true,
      })
      const { docs: versions } = await nextbase.findVersions({
        collection: topicsSlug,
        overrideAccess: true,
        where: { parent: { equals: topic.id } },
      })

      expect(versions).toHaveLength(1)
      expect(versions[0]?.id).not.toBe(topic.id)

      const draft = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        draft: true,
        joins: { members: { count: true } },
        overrideAccess: false,
      })

      expect(draft.members).toMatchObject({
        docs: [{ relationTo: articlesSlug, value: article.id }],
        hasNextPage: false,
        totalDocs: 1,
      })
    },
  )

  test.options(
    'should read draft relationships from versioned targets alongside live targets',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Featured' },
        overrideAccess: true,
      })
      const liveArticle = await nextbase.create({
        collection: articlesSlug,
        data: { title: 'M live', published: true, topics: [topic.id] },
        overrideAccess: true,
      })
      const draftArticle = await nextbase.create({
        collection: draftArticlesSlug,
        data: { title: 'Z old', visible: true },
        overrideAccess: true,
      })

      await nextbase.update({
        id: draftArticle.id,
        collection: draftArticlesSlug,
        data: { title: 'A draft', topics: [topic.id] },
        draft: true,
        overrideAccess: true,
      })

      const hiddenArticle = await nextbase.create({
        collection: draftArticlesSlug,
        data: { title: 'B hidden', visible: false },
        overrideAccess: true,
      })

      await nextbase.update({
        id: hiddenArticle.id,
        collection: draftArticlesSlug,
        data: { topics: [topic.id] },
        draft: true,
        overrideAccess: true,
      })

      const published = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        joins: { members: { count: true, sort: 'title' } },
        overrideAccess: false,
      })
      const draft = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        draft: true,
        joins: { members: { count: true, sort: 'title' } },
        overrideAccess: false,
      })

      expect(published.members).toMatchObject({
        docs: [{ relationTo: articlesSlug, value: liveArticle.id }],
        totalDocs: 1,
      })
      expect(draft.members).toMatchObject({
        docs: [
          { relationTo: draftArticlesSlug, value: draftArticle.id },
          { relationTo: articlesSlug, value: liveArticle.id },
        ],
        totalDocs: 2,
      })
    },
  )

  test.options(
    'should filter versioned members by a draft hasMany select field',
    { db: 'drizzle' },
    async ({ nextbase }) => {
      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Featured' },
        overrideAccess: true,
      })
      const article = await nextbase.create({
        collection: draftArticlesSlug,
        data: { title: 'Tagged', visible: true },
        overrideAccess: true,
      })

      await nextbase.update({
        id: article.id,
        collection: draftArticlesSlug,
        data: { tags: ['featured'], topics: [topic.id] },
        draft: true,
        overrideAccess: true,
      })

      const draft = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        draft: true,
        joins: { members: { count: true, where: { tags: { contains: 'featured' } } } },
        overrideAccess: false,
      })

      expect(draft.members).toMatchObject({
        docs: [{ relationTo: draftArticlesSlug, value: article.id }],
        totalDocs: 1,
      })
    },
  )

  test.options(
    'should filter draft members by the document createdAt timestamp',
    { db: () => !isMongo },
    async ({ nextbase }) => {
      const topic = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Featured' },
        overrideAccess: true,
      })
      const article = await nextbase.create({
        collection: draftArticlesSlug,
        data: {
          createdAt: '2020-01-01T00:00:00.000Z',
          title: 'Published',
          topics: [topic.id],
          visible: true,
        },
        overrideAccess: true,
      })

      expect(article.createdAt).toBe('2020-01-01T00:00:00.000Z')

      await nextbase.update({
        id: article.id,
        collection: draftArticlesSlug,
        data: { title: 'Draft' },
        draft: true,
        overrideAccess: true,
      })

      const result = await nextbase.findByID({
        id: topic.id,
        collection: topicsSlug,
        depth: 0,
        draft: true,
        joins: { members: { count: true, where: { createdAt: { equals: article.createdAt } } } },
        overrideAccess: false,
      })

      expect(result.members).toMatchObject({
        docs: [{ relationTo: draftArticlesSlug, value: article.id }],
        totalDocs: 1,
      })
    },
  )

  test.options(
    'should count and page members once for the requested parent and field',
    { db: () => !isMongo },
    async ({ nextbase }) => {
      const featured = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Featured' },
        overrideAccess: true,
      })
      const archives = await nextbase.create({
        collection: topicsSlug,
        data: { title: 'Archives' },
        overrideAccess: true,
      })
      const article = await nextbase.create({
        collection: articlesSlug,
        overrideAccess: true,
        data: {
          title: 'Visible member',
          published: true,
          topics: [featured.id, archives.id, featured.id],
        },
      })
      await nextbase.create({
        collection: articlesSlug,
        overrideAccess: true,
        data: { title: 'A hidden', published: false, topics: [featured.id] },
      })
      await nextbase.create({
        collection: articlesSlug,
        overrideAccess: true,
        data: {
          title: 'A other field',
          published: true,
          otherTopics: [featured.id],
          topics: [archives.id],
        },
      })
      const note = await nextbase.create({
        collection: notesSlug,
        overrideAccess: true,
        data: { title: 'Visible member', topics: featured.id },
      })
      await nextbase.create({
        collection: notesSlug,
        overrideAccess: true,
        data: { title: 'A excluded note', topics: featured.id },
      })

      const readPage = async ({ page }: { page: number }) => {
        const topic = await nextbase.findByID({
          id: featured.id,
          collection: topicsSlug,
          depth: 0,
          joins: {
            members: {
              count: true,
              limit: 1,
              page,
              sort: 'title',
              where: { title: { not_equals: 'A excluded note' } },
            },
          },
          overrideAccess: false,
        })
        return topic.members
      }

      expect(await readPage({ page: 1 })).toMatchObject({
        docs: [{ relationTo: articlesSlug, value: article.id }],
        hasNextPage: true,
        totalDocs: 2,
      })
      expect(await readPage({ page: 2 })).toMatchObject({
        docs: [{ relationTo: notesSlug, value: note.id }],
        hasNextPage: false,
        totalDocs: 2,
      })
    },
  )
})
