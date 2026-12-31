import type { Nextbase } from 'nextbase'

import { randomUUID } from 'crypto'
import path from 'path'
import { deepCopyObject } from 'nextbase'
import { assert } from 'ts-essentials'
import { fileURLToPath } from 'url'
import { expect } from 'vitest'

import type {
  Config,
  DeepPost,
  GlobalPost,
  LocalizedPost,
  Page,
  Point,
  Post,
  VersionedPost,
} from './nextbase-types.js'

import { test } from '../__helpers/int/vitest.js'
import { devUser } from '../credentials.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

test.suite('Select', { config: './config.ts', resetBetweenTests: false }, () => {
  test.describe('Local API - Base', () => {
    let post: Post
    let postId: number | string

    let point: Point
    let pointId: number | string

    test.beforeAll(async ({ nextbaseInstance: nextbase }) => {
      post = await createPost({ nextbase })
      postId = post.id

      point = await createPoint({ nextbase })
      pointId = point.id
    })

    test.describe('Include mode', () => {
      test('should select only id as default', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {},
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
        })
      })

      test('customID - should select only id as default', async ({ nextbase }) => {
        const { id } = await createCustomID({ nextbase })

        const res = await nextbase.findByID({
          id,
          collection: 'custom-ids',
          depth: 0,
          select: {},
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id,
        })
      })

      test('should select only number', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            number: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          number: post.number,
        })
      })

      test('customID - should select only text', async ({ nextbase }) => {
        const { id, text } = await createCustomID({ nextbase })

        const res = await nextbase.findByID({
          id,
          collection: 'custom-ids',
          depth: 0,
          select: {
            text: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id,
          text,
        })
      })

      test('should select only select', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            select: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          select: post.select,
        })
      })

      test('should select only hasMany select', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            selectMany: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          selectMany: post.selectMany,
        })
      })

      test('should select number and text', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            number: true,
            text: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          number: post.number,
          text: post.text,
        })
      })

      test('should select relationships', async ({ nextbase }) => {
        const res_1 = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            hasManyUpload: true,
          },
          overrideAccess: true,
        })

        expect(res_1).toStrictEqual({
          id: postId,
          hasManyUpload: post.hasManyUpload,
        })

        const res_2 = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            hasOne: true,
          },
          overrideAccess: true,
        })

        expect(res_2).toStrictEqual({
          id: postId,
          hasOne: post.hasOne,
        })

        const res_3 = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            hasManyPoly: true,
          },
          overrideAccess: true,
        })

        expect(res_3).toStrictEqual({
          id: postId,
          hasManyPoly: post.hasManyPoly,
        })
      })

      test('should select all the fields inside of group', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            group: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          group: post.group,
        })
      })

      test('should select text field inside of group', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            group: {
              text: true,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          group: {
            text: post.group?.text,
          },
        })
      })

      test('should select all the fields inside of named tab', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            tab: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          tab: post.tab,
        })
      })

      test('should select text field inside of named tab', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            tab: {
              text: true,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          tab: {
            text: post.tab?.text,
          },
        })
      })

      test('should select text field inside of unnamed tab', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            unnamedTabText: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          unnamedTabText: post.unnamedTabText,
        })
      })

      test('should select id as default from array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            array: {},
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          array: post.array?.map((item) => ({ id: item.id })),
        })
      })

      test('should select all the fields inside of array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            array: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          array: post.array,
        })
      })

      test('should select text field inside of array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            array: {
              text: true,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          array: post.array?.map((item) => ({
            id: item.id,
            text: item.text,
          })),
        })
      })

      test('should select base fields (id, blockType) inside of blocks', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            blocks: {},
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          blocks: post.blocks?.map((block) => ({ id: block.id, blockType: block.blockType })),
        })
      })

      test('should select all the fields inside of blocks', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            blocks: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          blocks: post.blocks,
        })
      })

      test('should select all the fields inside of specific block', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            blocks: {
              cta: true,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          blocks: post.blocks?.map((block) =>
            block.blockType === 'cta'
              ? block
              : {
                  id: block.id,
                  blockType: block.blockType,
                },
          ),
        })
      })

      test('should select a specific field inside of specific block', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            blocks: {
              cta: { ctaText: true },
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          blocks: post.blocks?.map((block) =>
            block.blockType === 'cta'
              ? { id: block.id, blockType: block.blockType, ctaText: block.ctaText }
              : {
                  id: block.id,
                  blockType: block.blockType,
                },
          ),
        })
      })

      test('should select a point field', async ({ nextbase }) => {
        if (nextbase.db.name === 'sqlite') {
          return
        }

        const res = await nextbase.findByID({
          id: pointId,
          collection: 'points',
          select: { point: true },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: pointId,
          point: point.point,
        })
      })
    })

    test.describe('Exclude mode', () => {
      test('should exclude only text field', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            text: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['text']

        expect(res).toStrictEqual(expected)
      })

      test('customID - should exclude text', async ({ nextbase }) => {
        const { id, createdAt, updatedAt } = await createCustomID({ nextbase })

        const res = await nextbase.findByID({
          id,
          collection: 'custom-ids',
          depth: 0,
          select: {
            text: false,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id,
          createdAt,
          updatedAt,
        })
      })

      test('should exclude number', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            number: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['number']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude select', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            select: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['select']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude hasMany select', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            selectMany: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['selectMany']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude number and text', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            number: false,
            text: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['text']
        delete expected['number']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude relationships', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            hasMany: false,
            hasManyPoly: false,
            hasOne: false,
            hasOnePoly: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['hasOne']
        delete expected['hasMany']
        delete expected['hasManyPoly']
        delete expected['hasOnePoly']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude group', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            group: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['group']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude text field inside of group', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            group: {
              text: false,
            },
          },
          overrideAccess: true,
        })

        const expected = deepCopyObject(post)

        delete expected.group?.text

        expect(res).toStrictEqual(expected)
      })

      test('should exclude array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            array: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['array']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude text field inside of array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            array: {
              text: false,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          ...post,
          array: post.array?.map((item) => ({
            id: item.id,
            number: item.number,
          })),
        })
      })

      test('should exclude blocks', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            blocks: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['blocks']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude all the fields inside of specific block while keeping base fields', async ({
        nextbase,
      }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            blocks: {
              cta: false,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          ...post,
          blocks: post.blocks?.map((block) =>
            block.blockType === 'cta' ? { id: block.id, blockType: block.blockType } : block,
          ),
        })
      })

      test('should exclude a specific field inside of specific block', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'posts',
          depth: 0,
          select: {
            blocks: {
              cta: { ctaText: false },
            },
          },
          overrideAccess: true,
        })

        const expectedPost = deepCopyObject(post)
        expect(res).toStrictEqual({
          ...expectedPost,
          blocks: expectedPost.blocks?.map((block) => {
            if ('ctaText' in block) {
              delete block['ctaText']
            }

            return block
          }),
        })
      })

      test('should exclude a point field', async ({ nextbase }) => {
        if (nextbase.db.name === 'sqlite') {
          return
        }
        const res = await nextbase.findByID({
          id: pointId,
          collection: 'points',
          select: { point: false },
          overrideAccess: true,
        })

        const copy = { ...point }

        delete copy['point']

        expect(res).toStrictEqual(copy)
      })
    })
  })

  test.describe('Local API - Localization', () => {
    let post: LocalizedPost
    let postId: number | string

    test.beforeAll(async ({ nextbaseInstance: nextbase }) => {
      post = await createLocalizedPost({ nextbase })
      postId = post.id
    })

    test.describe('Include mode', () => {
      test('should select only id as default', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {},
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
        })
      })

      test('should select only number', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            number: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          number: post.number,
        })
      })

      test('should select only select', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            select: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          select: post.select,
        })
      })

      test('should select only hasMany select', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            selectMany: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          selectMany: post.selectMany,
        })
      })

      test('should select number and text', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            number: true,
            text: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          number: post.number,
          text: post.text,
        })
      })

      test('should select all the fields inside of group', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            group: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          group: post.group,
        })
      })

      test('should select text field inside of group', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            group: {
              text: true,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          group: {
            text: post.group?.text,
          },
        })
      })

      test('should select localized text field inside of group', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            groupSecond: {
              text: true,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          groupSecond: {
            text: post.groupSecond?.text,
          },
        })
      })

      test('should select id as default from array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            array: {},
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          array: post.array?.map((item) => ({ id: item.id })),
        })
      })

      test('should select all the fields inside of array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            array: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          array: post.array,
        })
      })

      test('should select text field inside of localized array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            array: {
              text: true,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          array: post.array?.map((item) => ({
            id: item.id,
            text: item.text,
          })),
        })
      })

      test('should select localized text field inside of array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            arraySecond: {
              text: true,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          arraySecond: post.arraySecond?.map((item) => ({
            id: item.id,
            text: item.text,
          })),
        })
      })

      test('should select base fields (id, blockType) inside of blocks', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocks: {},
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          blocks: post.blocks?.map((block) => ({ id: block.id, blockType: block.blockType })),
        })
      })

      test('should select all the fields inside of blocks', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocks: true,
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          blocks: post.blocks,
        })
      })

      test('should select all the fields inside of specific block', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocks: {
              cta: true,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          blocks: post.blocks?.map((block) =>
            block.blockType === 'cta'
              ? block
              : {
                  id: block.id,
                  blockType: block.blockType,
                },
          ),
        })
      })

      test('should select a specific field inside of specific block', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocks: {
              cta: { ctaText: true },
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          blocks: post.blocks?.map((block) =>
            block.blockType === 'cta'
              ? { id: block.id, blockType: block.blockType, ctaText: block.ctaText }
              : {
                  id: block.id,
                  blockType: block.blockType,
                },
          ),
        })
      })

      test('should select a specific localized field inside of specific block 1', async ({
        nextbase,
      }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocksSecond: {
              second: { text: true },
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          blocksSecond: post.blocksSecond?.map((block) =>
            block.blockType === 'second'
              ? { id: block.id, blockType: block.blockType, text: block.text }
              : {
                  id: block.id,
                  blockType: block.blockType,
                },
          ),
        })
      })

      test('should select a specific localized field inside of specific block 2', async ({
        nextbase,
      }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocksSecond: {
              first: { firstText: true },
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          id: postId,
          blocksSecond: post.blocksSecond?.map((block) =>
            block.blockType === 'first'
              ? { id: block.id, blockType: block.blockType, firstText: block.firstText }
              : {
                  id: block.id,
                  blockType: block.blockType,
                },
          ),
        })
      })
    })

    test.describe('Exclude mode', () => {
      test('should exclude only text field', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            text: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['text']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude number', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            number: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['number']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude select', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            select: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['select']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude hasMany select', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            selectMany: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['selectMany']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude number and text', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            number: false,
            text: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['text']
        delete expected['number']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude group', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            group: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['group']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude text field inside of group', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            group: {
              text: false,
            },
          },
          overrideAccess: true,
        })

        const expected = deepCopyObject(post)

        delete expected.group?.text

        expect(res).toStrictEqual(expected)
      })

      test('should exclude localized text field inside of group', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            groupSecond: {
              text: false,
            },
          },
          overrideAccess: true,
        })

        const expected = deepCopyObject(post)

        delete expected.groupSecond?.text

        expect(res).toStrictEqual(expected)
      })

      test('should exclude array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            array: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['array']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude text field inside of array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            array: {
              text: false,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          ...post,
          array: post.array?.map((item) => ({
            id: item.id,
            number: item.number,
          })),
        })
      })

      test('should exclude localized text field inside of array', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            arraySecond: {
              text: false,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          ...post,
          arraySecond: post.arraySecond?.map((item) => ({
            id: item.id,
            number: item.number,
          })),
        })
      })

      test('should exclude blocks', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocks: false,
          },
          overrideAccess: true,
        })

        const expected = { ...post }

        delete expected['blocks']

        expect(res).toStrictEqual(expected)
      })

      test('should exclude all the fields inside of specific block while keeping base fields', async ({
        nextbase,
      }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocks: {
              cta: false,
            },
          },
          overrideAccess: true,
        })

        expect(res).toStrictEqual({
          ...post,
          blocks: post.blocks?.map((block) =>
            block.blockType === 'cta' ? { id: block.id, blockType: block.blockType } : block,
          ),
        })
      })

      test('should exclude a specific field inside of specific block', async ({ nextbase }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocks: {
              cta: { ctaText: false },
            },
          },
          overrideAccess: true,
        })

        const expectedPost = deepCopyObject(post)
        expect(res).toStrictEqual({
          ...expectedPost,
          blocks: expectedPost.blocks?.map((block) => {
            if ('ctaText' in block) {
              delete block['ctaText']
            }

            return block
          }),
        })
      })

      test('should exclude a specific localized field inside of specific block 1', async ({
        nextbase,
      }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocksSecond: {
              second: { text: false },
            },
          },
          overrideAccess: true,
        })

        const expectedPost = deepCopyObject(post)
        expect(res).toStrictEqual({
          ...expectedPost,
          blocksSecond: expectedPost.blocksSecond?.map((block) => {
            if (block.blockType === 'second') {
              delete block['text']
            }

            return block
          }),
        })
      })

      test('should exclude a specific localized field inside of specific block 2', async ({
        nextbase,
      }) => {
        const res = await nextbase.findByID({
          id: postId,
          collection: 'localized-posts',
          select: {
            blocksSecond: {
              first: { firstText: false },
            },
          },
          overrideAccess: true,
        })

        const expectedPost = deepCopyObject(post)
        expect(res).toStrictEqual({
          ...expectedPost,
          blocksSecond: expectedPost.blocksSecond?.map((block) => {
            if ('firstText' in block) {
              delete block['firstText']
            }

            return block
          }),
        })
      })
    })
  })

  test.describe('Local API - Deep Fields', () => {
    let post: DeepPost
    let postId: number | string

    test.beforeAll(async ({ nextbaseInstance: nextbase }) => {
      post = await createDeepPost({ nextbase })
      postId = post.id
    })

    test('should select deply group.array.group.text', async ({ nextbase }) => {
      const res = await nextbase.findByID({
        id: postId,
        collection: 'deep-posts',
        select: { group: { array: { group: { text: true } } } },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: postId,
        group: {
          array: post.group?.array?.map((item) => ({
            id: item.id,
            group: {
              text: item.group?.text,
            },
          })),
        },
      })
    })

    test('should select deply group.array.group.*', async ({ nextbase }) => {
      const res = await nextbase.findByID({
        id: postId,
        collection: 'deep-posts',
        select: { group: { array: { group: true } } },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: postId,
        group: {
          array: post.group?.array?.map((item) => ({
            id: item.id,
            group: item.group,
          })),
        },
      })
    })

    test('should select deply group.blocks.block.text', async ({ nextbase }) => {
      const res = await nextbase.findByID({
        id: postId,
        collection: 'deep-posts',
        select: { group: { blocks: { block: { text: true } } } },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: postId,
        group: {
          blocks: post.group?.blocks?.map((item) => ({
            id: item.id,
            blockType: item.blockType,
            text: item.text,
          })),
        },
      })
    })

    test('should select deply array.array.text', async ({ nextbase }) => {
      const res = await nextbase.findByID({
        id: postId,
        collection: 'deep-posts',
        select: { arrayTop: { arrayNested: { text: true } } },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: postId,
        arrayTop: post.arrayTop?.map((item) => ({
          id: item.id,
          arrayNested: item.arrayNested?.map((item) => ({
            id: item.id,
            text: item.text,
          })),
        })),
      })
    })
  })

  test.describe('Local API - Versioned Drafts Collection', () => {
    let post: VersionedPost
    let postId: number | string

    test.beforeAll(async ({ nextbaseInstance: nextbase }) => {
      post = await createVersionedPost({ nextbase })
      postId = post.id
    })

    test('should select only id as default', async ({ nextbase }) => {
      const res = await nextbase.findByID({
        id: postId,
        collection: 'versioned-posts',
        draft: true,
        select: {},
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: postId,
      })
    })

    test('should select only number', async ({ nextbase }) => {
      const res = await nextbase.findByID({
        id: postId,
        collection: 'versioned-posts',
        draft: true,
        select: {
          number: true,
        },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: postId,
        number: post.number,
      })
    })

    test('should exclude only number', async ({ nextbase }) => {
      const res = await nextbase.findByID({
        id: postId,
        collection: 'versioned-posts',
        draft: true,
        select: {
          number: false,
        },
        overrideAccess: true,
      })

      const expected = { ...post }

      delete expected['number']
      expect(res).toStrictEqual(expected)
    })

    test('should select number and text', async ({ nextbase }) => {
      const res = await nextbase.findByID({
        id: postId,
        collection: 'versioned-posts',
        draft: true,
        select: {
          number: true,
          text: true,
        },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: postId,
        number: post.number,
        text: post.text,
      })
    })

    test('nextbase.find should select number and text', async ({ nextbase }) => {
      const res = await nextbase.find({
        collection: 'versioned-posts',
        draft: true,
        select: {
          number: true,
          text: true,
        },
        where: {
          id: {
            equals: postId,
          },
        },
        overrideAccess: true,
      })

      expect(res.docs[0]).toStrictEqual({
        id: postId,
        number: post.number,
        text: post.text,
      })
    })

    test('should select base id field inside of array', async ({ nextbase }) => {
      const res = await nextbase.find({
        collection: 'versioned-posts',
        draft: true,
        select: {
          array: {},
        },
        where: {
          id: {
            equals: postId,
          },
        },
        overrideAccess: true,
      })

      expect(res.docs[0]).toStrictEqual({
        id: postId,
        array: post.array?.map((each) => ({ id: each.id })),
      })
    })

    test('should select base id field inside of blocks', async ({ nextbase }) => {
      const res = await nextbase.find({
        collection: 'versioned-posts',
        draft: true,
        select: {
          blocks: {},
        },
        where: {
          id: {
            equals: postId,
          },
        },
        overrideAccess: true,
      })

      expect(res.docs[0]).toStrictEqual({
        id: postId,
        blocks: post.blocks?.map((each) => ({ id: each.id, blockType: each.blockType })),
      })
    })

    test('should select with nextbase.findVersions', async ({ nextbase }) => {
      const res = await nextbase.findVersions({
        collection: 'versioned-posts',
        limit: 1,
        select: {
          version: {
            text: true,
          },
        },
        sort: '-updatedAt',
        where: { parent: { equals: postId } },
        overrideAccess: true,
      })

      // findVersions doesnt transform result with afterRead hook and so doesn't strip undefined values from the object
      // undefined values are happened with drizzle adapters because of transform/read

      const doc = res.docs[0]

      assert(doc)

      expect(doc.createdAt).toBeUndefined()
      expect(doc.updatedAt).toBeUndefined()
      expect(doc.version.number).toBeUndefined()
      expect(doc.version.createdAt).toBeUndefined()
      expect(doc.version.text).toBe(post.text)
    })

    test('should return a latest version with findByID and draft: true', async ({ nextbase }) => {
      const doc = await nextbase.create({
        collection: 'versioned-posts',
        data: { _status: 'draft', text: 'draft-post' },
        draft: true,
        overrideAccess: true,
      })

      const res = await nextbase.findByID({
        id: doc.id,
        collection: 'versioned-posts',
        draft: true,
        select: { text: true },
        overrideAccess: true,
      })
      expect(res.text).toBe('draft-post')
      await nextbase.update({
        id: doc.id,
        collection: 'versioned-posts',
        data: { _status: 'published', text: 'published' },
        overrideAccess: true,
      })

      const res_2 = await nextbase.findByID({
        id: doc.id,
        collection: 'versioned-posts',
        draft: true,
        select: { text: true },
        overrideAccess: true,
      })

      expect(res_2).toStrictEqual({
        id: res_2.id,
        text: 'published',
      })
    })

    test('should create versions with complete data when updating with select', async ({
      nextbase,
    }) => {
      // First, update the post with select to only return the id field
      const updatedPost = await nextbase.update({
        id: postId,
        collection: 'versioned-posts',
        data: {
          number: 999,
          text: 'updated text',
        },
        select: {},
        overrideAccess: true,
      })

      // The update operation should only return the selected field
      expect(updatedPost).toStrictEqual({
        id: postId,
      })

      // However, the created version should contain the complete document
      const versions = await nextbase.findVersions({
        collection: 'versioned-posts',
        limit: 1,
        sort: '-updatedAt',
        where: { parent: { equals: postId } },
        overrideAccess: true,
      })

      const latestVersion = versions.docs[0]
      assert(latestVersion)

      // The version should have complete data, not just the selected fields
      expect(latestVersion.version.text).toBe('updated text')
      expect(latestVersion.version.number).toBe(999)
      expect(latestVersion.version.array).toEqual(post.array)
      expect(latestVersion.version.blocks).toEqual(post.blocks)
    })
  })

  test.describe('Local API - Globals', () => {
    let globalPost: GlobalPost
    test.beforeAll(async ({ nextbaseInstance: nextbase }) => {
      globalPost = await nextbase.updateGlobal({
        slug: 'global-post',
        data: {
          number: 2,
          text: '3',
        },
        overrideAccess: true,
      })
    })

    test('should select with find', async ({ nextbase }) => {
      const res = await nextbase.findGlobal({
        slug: 'global-post',
        select: {
          text: true,
        },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: globalPost.id,
        text: globalPost.text,
      })
    })

    test('should select with update', async ({ nextbase }) => {
      const res = await nextbase.updateGlobal({
        slug: 'global-post',
        data: {},
        select: {
          text: true,
        },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: globalPost.id,
        text: globalPost.text,
      })
    })
  })

  test.describe('Local API - operations', () => {
    test('should apply select with create', async ({ nextbase }) => {
      const res = await nextbase.create({
        collection: 'posts',
        data: {
          number: 123,
          text: 'asd',
        },
        select: {
          text: true,
        },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: res.id,
        text: res.text,
      })
    })

    test('should apply select with updateByID', async ({ nextbase }) => {
      const post = await createPost({ nextbase })

      const res = await nextbase.update({
        id: post.id,
        collection: 'posts',
        data: {},
        select: { text: true },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: res.id,
        text: res.text,
      })
    })

    test('should apply select with updateBulk', async ({ nextbase }) => {
      const post = await createPost({ nextbase })

      const res = await nextbase.update({
        collection: 'posts',
        data: {},
        select: { text: true },
        where: {
          id: {
            equals: post.id,
          },
        },
        overrideAccess: true,
      })

      assert(res.docs[0])

      expect(res.docs[0]).toStrictEqual({
        id: res.docs[0].id,
        text: res.docs[0].text,
      })
    })

    test('should apply select with deleteByID', async ({ nextbase }) => {
      const post = await createPost({ nextbase })

      const res = await nextbase.delete({
        id: post.id,
        collection: 'posts',
        select: { text: true },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: res.id,
        text: res.text,
      })
    })

    test('should apply select with deleteBulk', async ({ nextbase }) => {
      const post = await createPost({ nextbase })

      const res = await nextbase.delete({
        collection: 'posts',
        select: { text: true },
        where: {
          id: {
            equals: post.id,
          },
        },
        overrideAccess: true,
      })

      assert(res.docs[0])

      expect(res.docs[0]).toStrictEqual({
        id: res.docs[0].id,
        text: res.docs[0].text,
      })
    })

    test('should apply select with duplicate', async ({ nextbase }) => {
      const post = await createPost({ nextbase })

      const res = await nextbase.duplicate({
        id: post.id,
        collection: 'posts',
        select: { text: true },
        overrideAccess: true,
      })

      expect(res).toStrictEqual({
        id: res.id,
        text: res.text,
      })
    })
  })

  test.describe('REST API - Base', () => {
    let post: Post
    let postId: number | string

    test.beforeAll(async ({ nextbaseInstance: nextbase }) => {
      post = await createPost({ nextbase })
      postId = post.id
    })

    test.describe('Include mode', () => {
      test('should select only text', async ({ restClient }) => {
        const res = await restClient
          .GET(`/posts/${postId}`, {
            query: {
              depth: 0,
              select: {
                text: true,
              } satisfies Config['collectionsSelect']['posts'],
            },
          })
          .then((res) => res.json())

        expect(res).toMatchObject({
          id: postId,
          text: post.text,
        })
      })

      test('should select number and text', async ({ restClient }) => {
        const res = await restClient
          .GET(`/posts/${postId}`, {
            query: {
              depth: 0,
              select: {
                number: true,
                text: true,
              } satisfies Config['collectionsSelect']['posts'],
            },
          })
          .then((res) => res.json())

        expect(res).toMatchObject({
          id: postId,
          number: post.number,
          text: post.text,
        })
      })

      test('should select all the fields inside of group', async ({ restClient }) => {
        const res = await restClient
          .GET(`/posts/${postId}`, {
            query: {
              depth: 0,
              select: {
                group: true,
              } satisfies Config['collectionsSelect']['posts'],
            },
          })
          .then((res) => res.json())

        expect(res).toMatchObject({
          id: postId,
          group: post.group,
        })
      })

      test('should select text field inside of group', async ({ restClient }) => {
        const res = await restClient
          .GET(`/posts/${postId}`, {
            query: {
              depth: 0,
              select: {
                group: { text: true },
              } satisfies Config['collectionsSelect']['posts'],
            },
          })
          .then((res) => res.json())

        expect(res).toMatchObject({
          id: postId,
          group: {
            text: post.group?.text,
          },
        })
      })
    })

    test.describe('Exclude mode', () => {
      test('should exclude only text field', async ({ restClient }) => {
        const res = await restClient
          .GET(`/posts/${postId}`, {
            query: {
              depth: 0,
              select: {
                text: false,
              } satisfies Config['collectionsSelect']['posts'],
            },
          })
          .then((res) => res.json())

        const expected = { ...post }

        delete expected['text']

        expect(res).toMatchObject(expected)
      })

      test('should exclude number', async ({ restClient }) => {
        const res = await restClient
          .GET(`/posts/${postId}`, {
            query: {
              depth: 0,
              select: {
                number: false,
              } satisfies Config['collectionsSelect']['posts'],
            },
          })
          .then((res) => res.json())

        const expected = { ...post }

        delete expected['number']

        expect(res).toMatchObject(expected)
      })

      test('should exclude number and text', async ({ restClient }) => {
        const res = await restClient
          .GET(`/posts/${postId}`, {
            query: {
              depth: 0,
              select: {
                number: false,
                text: false,
              } satisfies Config['collectionsSelect']['posts'],
            },
          })
          .then((res) => res.json())

        const expected = { ...post }

        delete expected['text']
        delete expected['number']

        expect(res).toMatchObject(expected)
      })

      test('should exclude text field inside of group', async ({ restClient }) => {
        const res = await restClient
          .GET(`/posts/${postId}`, {
            query: {
              depth: 0,
              select: {
                group: {
                  text: false,
                },
              } satisfies Config['collectionsSelect']['posts'],
            },
          })
          .then((res) => res.json())

        const expected = deepCopyObject(post)

        delete expected.group?.text

        expect(res).toMatchObject(expected)
      })
    })
  })

  test.describe('REST API - Logged in', () => {
    let token: string | undefined

    test.beforeAll(async ({ restClientInstance: restClient }) => {
      const response = await restClient.POST(`/users/login`, {
        body: JSON.stringify({
          email: devUser.email,
          password: devUser.password,
        }),
      })

      const data = await response.json()

      token = data.token
    })

    test('should return only select fields in user from /me', async ({ restClient }) => {
      const response = await restClient.GET(`/users/me`, {
        headers: {
          Authorization: `JWT ${token}`,
        },
        query: {
          depth: 0,
          select: {
            name: true,
          } satisfies Config['collectionsSelect']['users'],
        },
      })

      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.user.name).toBeDefined()
      expect(data.user.email).not.toBeDefined()
      expect(data.user.number).not.toBeDefined()
    })

    test('should return all fields by default in user from /me', async ({ restClient }) => {
      const response = await restClient.GET(`/users/me`, {
        headers: {
          Authorization: `JWT ${token}`,
        },
        query: {
          depth: 0,
        },
      })

      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.user.email).toBeDefined()
      expect(data.user.name).toBeDefined()
      expect(data.user.number).toBeDefined()
    })
  })

  test.describe('populate / defaultPopulate', () => {
    let homePage: Page
    let aboutPage: Page
    let expectedHomePage: {
      array: [
        {
          id: string
          title: string
        },
      ]
      blocks: [
        {
          blockType: string
          id: string
          title: string
        },
      ]
      id: number | string
      slug: string
    }
    let expectedHomePageOverride: { additional: string; id: number | string }
    test.beforeAll(async ({ nextbaseInstance: nextbase }) => {
      homePage = await nextbase.create({
        collection: 'pages',
        data: {
          slug: 'home',
          additional: 'additional-data',
          array: [
            {
              other: 'other',
              title: 'some-title',
            },
          ],
          blocks: [
            {
              blockType: 'some',
              other: 'other',
              title: 'some-title',
            },
          ],
          content: [],
        },
        depth: 0,
        overrideAccess: true,
      })

      expectedHomePage = {
        id: homePage.id,
        slug: homePage.slug,
        array: [
          {
            id: homePage.array![0]!.id!,
            title: homePage.array![0]!.title!,
          },
        ],
        blocks: [
          {
            id: homePage.blocks![0]!.id!,
            blockType: homePage.blocks![0]!.blockType,
            title: homePage.blocks![0]!.title!,
          },
        ],
      }
      expectedHomePageOverride = { id: homePage.id, additional: homePage.additional! }
      aboutPage = await nextbase.create({
        collection: 'pages',
        data: {
          slug: 'about',
          content: [
            {
              blockType: 'introduction',
              link: {
                doc: homePage.id,
                docHasManyPoly: [
                  {
                    relationTo: 'pages',
                    value: homePage.id,
                  },
                ],
                docMany: [homePage.id],
                docPoly: {
                  relationTo: 'pages',
                  value: homePage.id,
                },
                label: 'Visit our Home Page!',
              },
              richTextLexical: {
                root: {
                  type: 'root',
                  children: [
                    {
                      type: 'relationship',
                      format: '',
                      relationTo: 'pages',
                      value: homePage.id,
                      version: 2,
                    },
                  ],
                  direction: 'ltr',
                  format: '',
                  indent: 0,
                  version: 1,
                },
              },
              title: 'Contact Us',
            },
          ],
        },
        depth: 0,
        overrideAccess: true,
      })
    })

    test('local API - should populate with the defaultPopulate select shape', async ({
      nextbase,
    }) => {
      const result = await nextbase.findByID({
        id: aboutPage.id,
        collection: 'pages',
        depth: 1,
        overrideAccess: true,
      })

      const block = result.content![0]!

      const { doc, docHasManyPoly, docMany, docPoly } = block.link
      const richTextLexicalRel = block.richTextLexical!.root.children[0]!

      expect(doc).toStrictEqual(expectedHomePage)
      expect(docMany).toStrictEqual([expectedHomePage])
      expect(docPoly).toStrictEqual({
        relationTo: 'pages',
        value: expectedHomePage,
      })
      expect(docHasManyPoly).toStrictEqual([
        {
          relationTo: 'pages',
          value: expectedHomePage,
        },
      ])
      expect(richTextLexicalRel.value).toStrictEqual(expectedHomePage)
    })

    test('rEST API - should populate with the defaultPopulate select shape', async ({
      restClient,
    }) => {
      const restResult = await (
        await restClient.GET(`/pages/${aboutPage.id}`, { query: { depth: 1 } })
      ).json()

      const {
        content: [
          {
            link: { doc, docHasManyPoly, docMany, docPoly },
            richTextLexical: {
              root: {
                children: [richTextLexicalRel],
              },
            },
          },
        ],
      } = restResult

      expect(doc).toMatchObject(expectedHomePage)
      expect(docMany).toMatchObject([expectedHomePage])
      expect(docPoly).toMatchObject({
        relationTo: 'pages',
        value: expectedHomePage,
      })
      expect(docHasManyPoly).toMatchObject([
        {
          relationTo: 'pages',
          value: expectedHomePage,
        },
      ])
      expect(richTextLexicalRel.value).toMatchObject(expectedHomePage)
    })

    test('graphQL - should retrieve fields against defaultPopulate', async ({ restClient }) => {
      const query = `query {
        Pages {
          docs {
            id,
            content {
              ... on Introduction {
                link {
                  doc {
                    id,
                    additional,
                    slug,
                  }
                },
                richTextLexical(depth: 1)
              }
            }
          }
        }
      }`

      const {
        data: {
          Pages: {
            docs: [
              {
                content: [
                  {
                    link,
                    richTextLexical: {
                      root: {
                        children: [richTextLexicalRel],
                      },
                    },
                  },
                ],
              },
            ],
          },
        },
      } = await restClient
        .GRAPHQL_POST({
          body: JSON.stringify({ query }),
        })
        .then((res) => res.json())

      expect(link.doc).toMatchObject({
        id: homePage.id,
        slug: homePage.slug,
        additional: homePage.additional,
      })
      expect(richTextLexicalRel.value).toMatchObject(homePage)
    })

    test('graphQL - should return relationship fields when using select flag', async ({
      nextbase,
      restClient,
    }) => {
      // Create a related document first
      const rel = await nextbase.create({
        collection: 'rels',
        data: { text: 'graphql-rel-test' },
        overrideAccess: true,
      })

      // Create a post with the relationship
      const testPost = await nextbase.create({
        collection: 'posts',
        data: {
          hasMany: [rel.id],
          hasOne: rel.id,
          number: 42,
          text: 'graphql-select-test',
        },
        depth: 0,
        overrideAccess: true,
      })

      const testPostId = typeof testPost.id === 'string' ? `"${testPost.id}"` : testPost.id

      // Query with select: true to enable the GraphQL select optimization
      // This is the scenario from issue #14467 where relationship fields were returned as empty arrays
      const query = `query {
        Posts(where: { id: { equals: ${testPostId} } }, select: true) {
          docs {
            id
            text
            hasOne {
              id
              text
            }
            hasMany {
              id
              text
            }
          }
        }
      }`

      const response = await restClient
        .GRAPHQL_POST({
          body: JSON.stringify({ query }),
        })
        .then((res) => res.json())

      const doc = response.data?.Posts?.docs?.[0]

      expect(doc).toBeDefined()
      expect(doc.id).toBe(testPost.id)
      expect(doc.text).toBe('graphql-select-test')

      expect(doc.hasOne).toBeDefined()
      expect(doc.hasOne.id).toBe(rel.id)
      expect(doc.hasOne.text).toBe('graphql-rel-test')

      expect(doc.hasMany).toBeDefined()
      expect(doc.hasMany).toHaveLength(1)
      expect(doc.hasMany[0].id).toBe(rel.id)
      expect(doc.hasMany[0].text).toBe('graphql-rel-test')

      // Cleanup
      await nextbase.delete({ id: testPost.id, collection: 'posts', overrideAccess: true })
      await nextbase.delete({ id: rel.id, collection: 'rels', overrideAccess: true })
    })

    test('graphQL - should return polymorphic relationship fields when using select flag', async ({
      nextbase,
      restClient,
    }) => {
      // Create a related document
      const rel = await nextbase.create({
        collection: 'rels',
        data: { text: 'graphql-poly-test' },
        overrideAccess: true,
      })

      // Create a post with polymorphic relationships
      const testPost = await nextbase.create({
        collection: 'posts',
        data: {
          hasManyPoly: [{ relationTo: 'rels', value: rel.id }],
          hasOnePoly: { relationTo: 'rels', value: rel.id },
          number: 43,
          text: 'graphql-poly-select-test',
        },
        depth: 0,
        overrideAccess: true,
      })

      const testPostId = typeof testPost.id === 'string' ? `"${testPost.id}"` : testPost.id

      // Query with select: true
      const query = `query {
        Posts(where: { id: { equals: ${testPostId} } }, select: true) {
          docs {
            id
            text
            hasOnePoly {
              relationTo
              value {
                ...on Rel {
                  id
                  text
                }
              }
            }
            hasManyPoly {
              relationTo
              value {
                ...on Rel {
                  id
                  text
                }
              }
            }
          }
        }
      }`

      const response = await restClient
        .GRAPHQL_POST({
          body: JSON.stringify({ query }),
        })
        .then((res) => res.json())

      const doc = response.data?.Posts?.docs?.[0]

      expect(doc).toBeDefined()
      expect(doc.id).toBe(testPost.id)

      // Polymorphic hasOne
      expect(doc.hasOnePoly).toBeDefined()
      expect(doc.hasOnePoly.relationTo).toBe('rels')
      expect(doc.hasOnePoly.value.id).toBe(rel.id)
      expect(doc.hasOnePoly.value.text).toBe('graphql-poly-test')

      // Polymorphic hasMany
      expect(doc.hasManyPoly).toBeDefined()
      expect(doc.hasManyPoly).toHaveLength(1)
      expect(doc.hasManyPoly[0].relationTo).toBe('rels')
      expect(doc.hasManyPoly[0].value.id).toBe(rel.id)
      expect(doc.hasManyPoly[0].value.text).toBe('graphql-poly-test')

      // Cleanup
      await nextbase.delete({ id: testPost.id, collection: 'posts', overrideAccess: true })
      await nextbase.delete({ id: rel.id, collection: 'rels', overrideAccess: true })
    })

    test('local API - should populate and override defaultSelect select shape from the populate arg', async ({
      nextbase,
    }) => {
      const result = await nextbase.findByID({
        id: aboutPage.id,
        collection: 'pages',
        depth: 1,
        populate: {
          pages: {
            additional: true,
          },
        },
        overrideAccess: true,
      })

      const {
        docs: [resultFind],
      } = await nextbase.find({
        collection: 'pages',
        depth: 1,
        populate: {
          pages: {
            additional: true,
          },
        },
        where: {
          id: {
            equals: aboutPage.id,
          },
        },
        overrideAccess: true,
      })

      expect(resultFind).toStrictEqual(result)

      const block = result.content![0]!

      const { doc, docHasManyPoly, docMany, docPoly } = block.link
      const richTextLexicalRel = block.richTextLexical!.root.children[0]!

      expect(doc).toStrictEqual(expectedHomePageOverride)
      expect(docMany).toStrictEqual([expectedHomePageOverride])
      expect(docPoly).toStrictEqual({
        relationTo: 'pages',
        value: expectedHomePageOverride,
      })
      expect(docHasManyPoly).toStrictEqual([
        {
          relationTo: 'pages',
          value: expectedHomePageOverride,
        },
      ])

      expect(richTextLexicalRel.value).toStrictEqual(expectedHomePageOverride)
    })

    test('rEST API - should populate and override defaultSelect select shape from the populate arg', async ({
      restClient,
    }) => {
      const result = await restClient
        .GET(`/pages/${aboutPage.id}`, {
          query: {
            depth: 1,
            populate: {
              pages: {
                additional: true,
              },
            },
          },
        })
        .then((res) => res.json())

      const {
        content: [
          {
            link: { doc, docHasManyPoly, docMany, docPoly },
            richTextLexical: {
              root: {
                children: [richTextLexicalRel],
              },
            },
          },
        ],
      } = result

      expect(doc).toMatchObject(expectedHomePageOverride)
      expect(docMany).toMatchObject([expectedHomePageOverride])
      expect(docPoly).toMatchObject({
        relationTo: 'pages',
        value: expectedHomePageOverride,
      })
      expect(docHasManyPoly).toMatchObject([
        {
          relationTo: 'pages',
          value: expectedHomePageOverride,
        },
      ])

      expect(richTextLexicalRel.value).toMatchObject(expectedHomePageOverride)
    })

    test('should apply populate on depth 2', async ({ nextbase }) => {
      const page_1 = await nextbase.create({
        collection: 'pages',
        data: { slug: 'page-1', blocks: [{ blockType: 'some' }], relatedPage: null },
        overrideAccess: true,
      })
      const page_2 = await nextbase.create({
        collection: 'pages',
        data: { slug: 'page-2', relatedPage: page_1.id },
        overrideAccess: true,
      })
      const page_3 = await nextbase.create({
        collection: 'pages',
        data: { slug: 'page-3', relatedPage: page_2.id },
        overrideAccess: true,
      })
      const result = await nextbase.findByID({
        id: page_3.id,
        collection: 'pages',
        depth: 3,
        populate: { pages: { slug: true, relatedPage: true } },
        overrideAccess: true,
      })

      const relatedPage = result.relatedPage as Page

      expect(relatedPage.id).toBe(page_2.id)
      expect(relatedPage.relatedPage).toStrictEqual({
        id: page_1.id,
        slug: page_1.slug,
        relatedPage: null,
      })
    })
  })

  test('should auto-select field2 when caller selects field1 on collections', async ({
    nextbase,
  }) => {
    const { id } = await nextbase.create({
      collection: 'force-select',
      data: { field1: 'one', field2: 'two', text: 'control' },
      overrideAccess: true,
    })

    // Caller selects `field1` → hook auto-selects `field2`.
    const augmented = await nextbase.findByID({
      id,
      collection: 'force-select',
      select: { field1: true },
      overrideAccess: true,
    })

    expect(augmented).toStrictEqual({
      id,
      field1: 'one',
      field2: 'two',
    })

    // Caller selects `text` (not field1) → hook returns args unchanged, `field2` excluded.
    const notAugmented = await nextbase.findByID({
      id,
      collection: 'force-select',
      select: { text: true },
      overrideAccess: true,
    })

    expect(notAugmented).toStrictEqual({
      id,
      text: 'control',
    })

    await nextbase.delete({ id, collection: 'force-select', overrideAccess: true })
  })

  test('should auto-select field2 when caller selects field1 on globals', async ({ nextbase }) => {
    const { id } = await nextbase.updateGlobal({
      slug: 'force-select-global',
      data: { field1: 'one', field2: 'two', text: 'control' },
      overrideAccess: true,
    })

    const augmented = await nextbase.findGlobal({
      slug: 'force-select-global',
      select: { field1: true },
      overrideAccess: true,
    })

    expect(augmented).toStrictEqual({
      id,
      field1: 'one',
      field2: 'two',
    })
  })

  test('should pass req + select context to the select function', async ({ nextbase }) => {
    const calls: Array<{ operation: string; selectKeys?: string[]; userEmail?: string }> = []

    const collection = nextbase.config.collections.find((c) => c.slug === 'force-select')!
    const originalSelect = collection.select

    collection.select = (args) => {
      calls.push({
        operation: args.operation,
        selectKeys: args.select ? Object.keys(args.select) : undefined,
        userEmail: args.req?.user?.email,
      })
      return undefined
    }

    try {
      const created = await nextbase.create({
        collection: 'force-select',
        data: { field1: 'a', field2: 'b' },
        select: { field1: true },
        overrideAccess: true,
      })

      await nextbase.findByID({
        id: created.id,
        collection: 'force-select',
        select: { field1: true },
        overrideAccess: true,
      })

      await nextbase.delete({ id: created.id, collection: 'force-select', overrideAccess: true })

      const operations = calls.map((c) => c.operation)
      expect(operations).toContain('create')
      expect(operations).toContain('read')
      expect(operations).toContain('delete')

      const readCall = calls.find((c) => c.operation === 'read')
      expect(readCall?.selectKeys).toEqual(['field1'])
    } finally {
      collection.select = originalSelect
    }
  })

  test('should properly return relationships when using select on block with depth 0', async ({
    nextbase,
  }) => {
    const rel_1 = await nextbase.create({
      collection: 'rels',
      data: { text: 'rel-1' },
      overrideAccess: true,
    })
    const doc = await nextbase.create({
      collection: 'relationships-blocks',
      data: {
        blocks: [
          {
            blockType: 'block',
            hasMany: [rel_1],
            hasOne: rel_1,
          },
        ],
      },
      overrideAccess: true,
    })
    const result = await nextbase.findByID({
      id: doc.id,
      collection: 'relationships-blocks',
      depth: 0,
      select: { blocks: true },
      overrideAccess: true,
    })

    expect(result.blocks[0]?.hasOne).toBe(rel_1.id)
    expect(result.blocks[0]?.hasMany).toEqual([rel_1.id])
  })

  test('should populate relationships when using select on block', async ({ nextbase }) => {
    const rel_1 = await nextbase.create({
      collection: 'rels',
      data: { text: 'rel-1' },
      overrideAccess: true,
    })
    const doc = await nextbase.create({
      collection: 'relationships-blocks',
      data: {
        blocks: [
          {
            blockType: 'block',
            hasMany: [rel_1],
            hasOne: rel_1,
          },
        ],
      },
      overrideAccess: true,
    })

    const result = await nextbase.findByID({
      id: doc.id,
      collection: 'relationships-blocks',
      depth: 1,
      select: { blocks: true },
      overrideAccess: true,
    })

    expect(result.blocks[0]?.hasOne.text).toBe('rel-1')
    expect(result.blocks[0]?.hasMany[0].text).toBe('rel-1')
  })
})

async function createPost({ nextbase }: { nextbase: Nextbase }) {
  const upload = await nextbase.create({
    collection: 'upload',
    data: {},
    filePath: path.resolve(dirname, 'image.jpg'),
    overrideAccess: true,
  })

  const relation = await nextbase.create({
    collection: 'rels',
    data: {},
    depth: 0,
    overrideAccess: true,
  })

  return nextbase.create({
    collection: 'posts',
    data: {
      array: [
        {
          number: 1,
          text: 'text',
        },
      ],
      blocks: [
        {
          blockType: 'cta',
          ctaText: 'cta-text',
          text: 'text',
        },
        {
          blockType: 'intro',
          introText: 'intro-text',
          text: 'text',
        },
      ],
      group: {
        number: 1,
        text: 'text',
      },
      hasMany: [relation],
      hasManyPoly: [{ relationTo: 'rels', value: relation }],
      hasManyUpload: [upload],
      hasOne: relation,
      hasOnePoly: { relationTo: 'rels', value: relation },
      number: 1,
      select: 'a',
      selectMany: ['a'],
      tab: {
        number: 1,
        text: 'text',
      },
      text: 'text',
      unnamedTabNumber: 2,
      unnamedTabText: 'text2',
    },
    depth: 0,
    overrideAccess: true,
  })
}

function createLocalizedPost({ nextbase }: { nextbase: Nextbase }) {
  return nextbase.create({
    collection: 'localized-posts',
    data: {
      array: [
        {
          number: 1,
          text: 'text',
        },
      ],
      arraySecond: [
        {
          number: 1,
          text: 'text',
        },
      ],
      blocks: [
        {
          blockType: 'cta',
          ctaText: 'cta-text',
          text: 'text',
        },
        {
          blockType: 'intro',
          introText: 'intro-text',
          text: 'text',
        },
      ],
      blocksSecond: [
        {
          blockType: 'second',
          secondText: 'cta-text',
          text: 'text',
        },
        {
          blockType: 'first',
          firstText: 'intro-text',
          text: 'text',
        },
      ],
      group: {
        number: 1,
        text: 'text',
      },
      groupSecond: {
        number: 1,
        text: 'text',
      },
      number: 1,
      select: 'a',
      selectMany: ['a'],
      text: 'text',
    },
    depth: 0,
    overrideAccess: true,
  })
}

function createDeepPost({ nextbase }: { nextbase: Nextbase }) {
  return nextbase.create({
    collection: 'deep-posts',
    data: {
      arrayTop: [{ arrayNested: [{ number: 34, text: 'text2' }], text: 'text1' }],
      group: {
        array: [{ group: { number: 1, text: 'text-3' } }],
        blocks: [{ blockType: 'block', number: 3, text: 'text-4' }],
      },
    },
    overrideAccess: true,
  })
}

function createVersionedPost({ nextbase }: { nextbase: Nextbase }) {
  return nextbase.create({
    collection: 'versioned-posts',
    data: {
      array: [{ text: 'hello' }],
      blocks: [{ blockType: 'test', text: 'hela' }],
      number: 2,
      text: 'text',
    },
    overrideAccess: true,
  })
}

function createPoint({ nextbase }: { nextbase: Nextbase }) {
  return nextbase.create({
    collection: 'points',
    data: { point: [10, 20], text: 'some' },
    overrideAccess: true,
  })
}

let id = 1

function createCustomID({ nextbase }: { nextbase: Nextbase }) {
  return nextbase.create({
    collection: 'custom-ids',
    data: { id: id++, text: randomUUID() },
    overrideAccess: true,
  })
}
