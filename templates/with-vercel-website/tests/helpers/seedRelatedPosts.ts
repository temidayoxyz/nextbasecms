import type { Nextbase, RequiredDataFromCollectionSlug } from 'nextbase'

import path from 'path'
import { getNextbase } from 'nextbase'
import { fileURLToPath } from 'url'

import config from '../../src/nextbase.config.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Revalidation hooks call `revalidatePath`, which is unavailable outside a Next request.
const disableRevalidate = { context: { disableRevalidate: true } }

export const relatedPostsFixture = {
  categorySlug: 'test-category',
  categoryTitle: 'Test Category',
  imageAlt: 'Test image',
  postSlug: 'test-post-with-related-posts',
  postTitle: 'Test Post With Related Posts',
  relatedPostSlug: 'test-related-post',
  relatedPostTitle: 'Test Related Post',
}

/**
 * Creates a published post that links to one related post, where the related
 * post has both an SEO image and a category. Gives the related-post cards on
 * the post page something to render.
 */
export async function seedRelatedPosts(): Promise<void> {
  const nextbase = await getNextbase({ config })

  await deleteFixture({ nextbase })

  const category = await nextbase.create({
    collection: 'categories',
    data: {
      slug: relatedPostsFixture.categorySlug,
      title: relatedPostsFixture.categoryTitle,
    },
    overrideAccess: true,
    ...disableRevalidate,
  })

  const image = await nextbase.create({
    collection: 'media',
    data: { alt: relatedPostsFixture.imageAlt },
    filePath: path.resolve(dirname, '../../src/endpoints/seed/image-post1.webp'),
    overrideAccess: true,
    ...disableRevalidate,
  })

  const relatedPost = await nextbase.create({
    collection: 'posts',
    data: {
      _status: 'published',
      categories: [category.id],
      content: buildContent('Related post content.'),
      meta: { image: image.id },
      slug: relatedPostsFixture.relatedPostSlug,
      title: relatedPostsFixture.relatedPostTitle,
    },
    overrideAccess: true,
    ...disableRevalidate,
  })

  await nextbase.create({
    collection: 'posts',
    data: {
      _status: 'published',
      content: buildContent('Post content.'),
      relatedPosts: [relatedPost.id],
      slug: relatedPostsFixture.postSlug,
      title: relatedPostsFixture.postTitle,
    },
    overrideAccess: true,
    ...disableRevalidate,
  })
}

export async function cleanupRelatedPosts(): Promise<void> {
  const nextbase = await getNextbase({ config })

  await deleteFixture({ nextbase })
}

async function deleteFixture({ nextbase }: { nextbase: Nextbase }): Promise<void> {
  await nextbase.delete({
    collection: 'posts',
    where: {
      slug: {
        in: [relatedPostsFixture.postSlug, relatedPostsFixture.relatedPostSlug],
      },
    },
    overrideAccess: true,
    ...disableRevalidate,
  })

  await nextbase.delete({
    collection: 'categories',
    where: {
      slug: { equals: relatedPostsFixture.categorySlug },
    },
    overrideAccess: true,
    ...disableRevalidate,
  })

  await nextbase.delete({
    collection: 'media',
    where: {
      alt: { equals: relatedPostsFixture.imageAlt },
    },
    overrideAccess: true,
    ...disableRevalidate,
  })
}

function buildContent(text: string): RequiredDataFromCollectionSlug<'posts'>['content'] {
  return {
    root: {
      type: 'root',
      children: [
        {
          type: 'paragraph',
          children: [
            {
              type: 'text',
              detail: 0,
              format: 0,
              mode: 'normal',
              style: '',
              text,
              version: 1,
            },
          ],
          direction: null,
          format: '',
          indent: 0,
          textFormat: 0,
          textStyle: '',
          version: 1,
        },
      ],
      direction: null,
      format: '',
      indent: 0,
      version: 1,
    },
  }
}
