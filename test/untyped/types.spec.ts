import type { UploadData } from '@nextbasecms/richtext-lexical'
import type {
  DataFromCollectionSlug,
  Job,
  JobTaskStatus,
  JsonObject,
  Nextbase,
  TypedCollection,
  TypeWithID,
} from 'nextbase'

import { describe, expect, test } from 'tstyche'

declare const nextbase: Nextbase

describe('Untyped Nextbase types', () => {
  test('should use the generic upload document fallback for UploadData', () => {
    expect<Extract<UploadData['value'], object>>().type.toBe<JsonObject & TypeWithID>()
    expect<Extract<UploadData['value'], number | string>>().type.toBe<number | string>()
  })

  test('should expose managed and generic collection fallbacks', () => {
    expect<TypedCollection['nextbase-jobs']['createdAt']>().type.toBe<string>()
    expect<TypedCollection['nextbase-jobs']['taskStatus']>().type.toBe<JobTaskStatus>()
    expect<TypedCollection['custom-collection']['id']>().type.toBe<number | string>()
    expect<DataFromCollectionSlug<'custom-collection'>>().type.toBe<
      TypedCollection['custom-collection']
    >()
  })

  test('should use the nextbase-jobs collection fallback for Job', () => {
    expect<Job['id']>().type.toBe<number | string>()
    expect<Job['input']>().type.toBe<object>()
    expect<Job['processingToken']>().type.toBe<null | string | undefined>()
    expect<Job['processingUntil']>().type.toBe<null | string | undefined>()
    expect<Job['taskStatus']>().type.toBe<JobTaskStatus>()
  })

  test('should narrow Job input from an explicit input type', () => {
    expect<Job<{ message: string }>['input']>().type.toBe<{ message: string }>()
  })

  test('should preserve untyped collection operations', () => {
    expect(
      nextbase.create({
        collection: 'custom-collection',
        data: {
          title: 'Example',
        },
        overrideAccess: true,
      }),
    ).type.toBe<Promise<JsonObject & TypeWithID>>()
  })
})
