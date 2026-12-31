import type { CollectionSlug, GlobalSlug, Nextbase, NextbaseRequest } from 'nextbase'

import { resolve } from 'node:path'
import { formatAdminURL } from 'nextbase/shared'

import { contactForm as contactFormData } from './contact-form'
import { contact as contactPageData } from './contact-page'
import { home } from './home'
import { image1 } from './image-1'
import { image2 } from './image-2'
import { imageHero1 } from './image-hero-1'
import { post1 } from './post-1'
import { post2 } from './post-2'
import { post3 } from './post-3'

const collections: CollectionSlug[] = [
  'categories',
  'media',
  'pages',
  'posts',
  'forms',
  'form-submissions',
  'search',
]

const globals = ['header', 'footer'] as const satisfies GlobalSlug[]

const categories = ['Technology', 'News', 'Finance', 'Design', 'Software', 'Engineering']

export class SiteAlreadyInitialized extends Error {}

export const seed = async ({
  nextbase,
  req,
}: {
  nextbase: Nextbase
  req: NextbaseRequest
}): Promise<void> => {
  const author = req.user
  if (!author || author.collection !== 'users') throw Error('Sign in to initialize a website.')
  const access = { overrideAccess: false, req, user: author } as const
  for (const collection of collections) {
    const result = await nextbase.count({ collection, ...access })
    if (result.totalDocs) throw new SiteAlreadyInitialized(collection)
  }
  for (const slug of globals) {
    const global = await nextbase.findGlobal({ slug, depth: 0, ...access })
    if (global.navItems?.length) throw new SiteAlreadyInitialized(slug)
  }

  nextbase.logger.info(`— Seeding media...`)

  const imagePath = (name: string) => resolve(process.cwd(), 'src/endpoints/seed', name)

  const [image1Doc, image2Doc, image3Doc, imageHomeDoc] = await Promise.all([
    nextbase.create({
      collection: 'media',
      data: image1,
      filePath: imagePath('image-post1.webp'),
      ...access,
    }),
    nextbase.create({
      collection: 'media',
      data: image2,
      filePath: imagePath('image-post2.webp'),
      ...access,
    }),
    nextbase.create({
      collection: 'media',
      data: image2,
      filePath: imagePath('image-post3.webp'),
      ...access,
    }),
    nextbase.create({
      collection: 'media',
      data: imageHero1,
      filePath: imagePath('image-hero1.webp'),
      ...access,
    }),
    ...categories.map((category) =>
      nextbase.create({
        collection: 'categories',
        data: {
          title: category,
          slug: category,
        },
        ...access,
      }),
    ),
  ])

  nextbase.logger.info(`— Seeding posts...`)

  // Do not create posts with `Promise.all` because we want the posts to be created in order
  // This way we can sort them by `createdAt` or `publishedAt` and they will be in the expected order
  const post1Doc = await nextbase.create({
    collection: 'posts',
    depth: 0,
    context: {
      disableRevalidate: true,
    },
    data: post1({ heroImage: image1Doc, blockImage: image2Doc, author }),
    ...access,
  })

  const post2Doc = await nextbase.create({
    collection: 'posts',
    depth: 0,
    context: {
      disableRevalidate: true,
    },
    data: post2({ heroImage: image2Doc, blockImage: image3Doc, author }),
    ...access,
  })

  const post3Doc = await nextbase.create({
    collection: 'posts',
    depth: 0,
    context: {
      disableRevalidate: true,
    },
    data: post3({ heroImage: image3Doc, blockImage: image1Doc, author }),
    ...access,
  })

  // update each post with related posts
  await nextbase.update({
    id: post1Doc.id,
    collection: 'posts',
    data: {
      relatedPosts: [post2Doc.id, post3Doc.id],
    },
    ...access,
  })
  await nextbase.update({
    id: post2Doc.id,
    collection: 'posts',
    data: {
      relatedPosts: [post1Doc.id, post3Doc.id],
    },
    ...access,
  })
  await nextbase.update({
    id: post3Doc.id,
    collection: 'posts',
    data: {
      relatedPosts: [post1Doc.id, post2Doc.id],
    },
    ...access,
  })

  nextbase.logger.info(`— Seeding contact form...`)

  const contactForm = await nextbase.create({
    collection: 'forms',
    depth: 0,
    data: contactFormData,
    ...access,
  })

  nextbase.logger.info(`— Seeding pages...`)

  const [_, contactPage] = await Promise.all([
    nextbase.create({
      collection: 'pages',
      depth: 0,
      data: home({ heroImage: imageHomeDoc, metaImage: image2Doc }),
      ...access,
    }),
    nextbase.create({
      collection: 'pages',
      depth: 0,
      data: contactPageData({ contactForm: contactForm }),
      ...access,
    }),
  ])

  nextbase.logger.info(`— Seeding globals...`)

  await Promise.all([
    nextbase.updateGlobal({
      slug: 'header',
      data: {
        navItems: [
          {
            link: {
              type: 'custom',
              label: 'Posts',
              url: '/posts',
            },
          },
          {
            link: {
              type: 'reference',
              label: 'Contact',
              reference: {
                relationTo: 'pages',
                value: contactPage.id,
              },
            },
          },
        ],
      },
      ...access,
    }),
    nextbase.updateGlobal({
      slug: 'footer',
      data: {
        navItems: [
          {
            link: {
              type: 'custom',
              label: 'Admin',
              url: formatAdminURL({ adminRoute: nextbase.config.routes.admin, path: '/' }),
            },
          },
        ],
      },
      ...access,
    }),
  ])

  nextbase.logger.info('Seeded database successfully!')
}
