import type { Nextbase } from 'nextbase'

import { seedDB } from '../__helpers/shared/clearAndSeed/seed.js'
import { executePromises } from '../__helpers/shared/executePromises.js'
import { devUser } from '../credentials.js'
import { categoriesSlug } from './collections/Categories/index.js'
import { pagesSlug } from './collections/Pages/index.js'
import { postsSlug } from './collections/Posts/index.js'
import { relationshipsSlug } from './collections/Relationships/index.js'

export const seed = async (_nextbase: Nextbase) => {
  await executePromises(
    [
      () =>
        _nextbase.create({
          collection: 'users',
          data: {
            email: devUser.email,
            password: devUser.password,
          },
          depth: 0,
          overrideAccess: true,
        }),
      async () => {
        const [category1, category2] = await Promise.all([
          _nextbase.create({
            collection: categoriesSlug,
            data: {
              title: 'Category 1',
            },
            overrideAccess: true,
          }),
          _nextbase.create({
            collection: categoriesSlug,
            data: {
              title: 'Category 2',
            },
            overrideAccess: true,
          }),
        ])

        // Create 30 pages, one for each post
        const pages = await Promise.all(
          Array.from({ length: 30 }).map(async (_, index) =>
            _nextbase.create({
              collection: pagesSlug,
              data: {
                title: `Page ${index + 1}`,
              },
              overrideAccess: true,
            }),
          ),
        )

        await Promise.all(
          Array.from({ length: 30 }).map(async (_, index) =>
            _nextbase.create({
              collection: postsSlug,
              data: {
                category: index < 15 ? category1.id : category2.id,
                page: pages[index]!.id,
                title: `Post ${index + 1}`,
              },
              overrideAccess: true,
            }),
          ),
        )

        await _nextbase.create({
          collection: 'posts',
          data: {
            category: category1.id,
            title: 'Find me',
          },
          overrideAccess: true,
        })

        await _nextbase.create({
          collection: 'posts',
          data: {
            category: category2.id,
            title: 'Find me',
          },
          overrideAccess: true,
        })

        // Get the first post for polymorphic relationships
        const firstPost = await _nextbase.find({
          collection: postsSlug,
          limit: 1,
          overrideAccess: true,
        })

        // Create relationship test documents
        await Promise.all([
          // Document with PolyHasOneRelationship to category
          _nextbase.create({
            collection: relationshipsSlug,
            data: {
              PolyHasOneRelationship: {
                relationTo: categoriesSlug,
                value: category1.id,
              },
              title: 'Poly HasOne (Category)',
            },
            overrideAccess: true,
          }),

          // Document with PolyHasOneRelationship to post
          _nextbase.create({
            collection: relationshipsSlug,
            data: {
              PolyHasOneRelationship: {
                relationTo: postsSlug,
                value: firstPost.docs[0]?.id ?? '',
              },
              title: 'Poly HasOne (Post)',
            },
            overrideAccess: true,
          }),

          // Document with PolyHasManyRelationship to both categories and posts
          _nextbase.create({
            collection: relationshipsSlug,
            data: {
              PolyHasManyRelationship: [
                {
                  relationTo: categoriesSlug,
                  value: category1.id,
                },
                {
                  relationTo: postsSlug,
                  value: firstPost.docs[0]?.id ?? '',
                },
                {
                  relationTo: categoriesSlug,
                  value: category2.id,
                },
              ],
              title: 'Poly HasMany (Mixed)',
            },
            overrideAccess: true,
          }),

          // Document with MonoHasOneRelationship
          _nextbase.create({
            collection: relationshipsSlug,
            data: {
              MonoHasOneRelationship: category1.id,
              title: 'Mono HasOne',
            },
            overrideAccess: true,
          }),

          // Document with MonoHasManyRelationship
          _nextbase.create({
            collection: relationshipsSlug,
            data: {
              MonoHasManyRelationship: [category1.id, category2.id],
              title: 'Mono HasMany',
            },
            overrideAccess: true,
          }),

          // Documents with no relationships (for "No Value" testing)
          _nextbase.create({
            collection: relationshipsSlug,
            data: {
              title: 'No Relationships 1',
            },
            overrideAccess: true,
          }),

          _nextbase.create({
            collection: relationshipsSlug,
            data: {
              title: 'No Relationships 2',
            },
            overrideAccess: true,
          }),
        ])
      },
    ],
    false,
  )
}

export async function clearAndSeedEverything(_nextbase: Nextbase) {
  return await seedDB({
    _nextbase,
    collectionSlugs: [postsSlug, categoriesSlug, pagesSlug, relationshipsSlug, 'users', 'media'],
    seedFunction: seed,
    snapshotKey: 'groupByTests',
    // uploadsDir: path.resolve(dirname, './collections/Upload/uploads'),
  })
}
