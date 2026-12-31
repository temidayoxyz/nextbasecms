import { sql } from 'drizzle-orm'
import { expect } from 'vitest'

// The full v2-v3 migration needs a v2 schema snapshot, so this calls its relationships step directly
// eslint-disable-next-line nextbase/no-relative-monorepo-imports
import { migrateRelationships } from '../../../packages/drizzle/src/postgres/predefinedMigrations/v2-v3/migrateRelationships.js'
import { test } from '../../__helpers/int/vitest.js'

test.suite(
  'Postgres relationships v2-v3 migration with text IDs',
  { config: './config.textIDs.ts', db: (adapter) => adapter === 'postgres' },
  () => {
    test('should move relationships of documents whose IDs contain SQL without running it', async ({
      nextbase,
    }) => {
      const author = await nextbase.create({
        collection: 'users',
        data: { email: 'author@example.com', password: 'test' },
        overrideAccess: true,
      })
      const injectedID = "x') OR 1=1; UPDATE users SET email = 'owned@example.com'; --"

      await nextbase.create({
        collection: 'text-id-posts',
        data: { id: injectedID },
        overrideAccess: true,
      })
      await nextbase.create({
        collection: 'text-id-posts',
        data: { id: 'regular' },
        overrideAccess: true,
      })

      // The v2 schema stored single relationships in a `_rels` table
      await nextbase.db.drizzle.execute(
        sql`CREATE TABLE text_id_posts_rels (id serial PRIMARY KEY, "order" integer, parent_id varchar NOT NULL, path varchar NOT NULL, users_id integer)`,
      )

      try {
        await nextbase.db.drizzle.execute(
          sql`INSERT INTO text_id_posts_rels (parent_id, path, users_id) VALUES (${injectedID}, 'author', ${author.id}), ('regular', 'author', ${author.id})`,
        )

        await migrateRelationships({
          adapter: nextbase.db as unknown as Parameters<typeof migrateRelationships>[0]['adapter'],
          collectionSlug: 'text-id-posts',
          db: nextbase.db.drizzle,
          debug: false,
          fields: nextbase.collections['text-id-posts'].config.flattenedFields,
          isVersions: false,
          pathsToQuery: new Set(['author']),
          nextbase,
          tableName: 'text_id_posts',
        })
      } finally {
        await nextbase.db.drizzle.execute(sql`DROP TABLE IF EXISTS text_id_posts_rels`)
      }

      const posts = await nextbase.find({
        collection: 'text-id-posts',
        depth: 0,
        overrideAccess: true,
        sort: 'id',
      })

      expect(posts.docs.map(({ id, author }) => ({ id, author }))).toStrictEqual([
        { id: 'regular', author: author.id },
        { id: injectedID, author: author.id },
      ])

      const storedAuthor = await nextbase.findByID({
        id: author.id,
        collection: 'users',
        overrideAccess: true,
      })

      expect(storedAuthor.email).toBe('author@example.com')
    })
  },
)
