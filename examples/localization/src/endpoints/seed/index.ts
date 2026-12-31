import type { CollectionSlug, GlobalSlug, Nextbase, NextbaseRequest } from 'nextbase'

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

import { contactForm as contactFormData } from './contact-form'
import { contact as contactPageData } from './contact-page'
import { home } from './home'
import { image1 } from './image-1'
import { image2 } from './image-2'
import { post1, post1_es } from './post-1'
import { post2, post2_es } from './post-2'
import { post3, post3_es } from './post-3'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const collections: CollectionSlug[] = [
  'categories',
  'media',
  'pages',
  'posts',
  'forms',
  'form-submissions',
  // 'search', TO-DO: enable again!
]
const globals = ['header', 'footer'] as const satisfies GlobalSlug[]

// Next.js revalidation errors are normal when seeding the database without a server running
// i.e. running `yarn seed` locally instead of using the admin UI within an active app
// The app is not running to revalidate the pages and so the API routes are not available
// These error messages can be ignored: `Error hitting revalidate route for...`
export const seed = async ({
  nextbase,
  req,
}: {
  nextbase: Nextbase
  req: NextbaseRequest
}): Promise<void> => {
  nextbase.logger.info('Seeding database...')

  // we need to clear the media directory before seeding
  // as well as the collections and globals
  // this is because while `yarn seed` drops the database
  // the custom `/api/seed` endpoint does not

  // #region Clearing database
  nextbase.logger.info(`— Clearing media...`)

  const mediaDir = path.resolve(dirname, '../../public/media')
  if (fs.existsSync(mediaDir)) {
    fs.rmSync(mediaDir, { recursive: true })
  }

  nextbase.logger.info(`— Clearing collections and globals...`)

  // clear the database
  for (const global of globals) {
    await nextbase.updateGlobal({
      slug: global,
      data: {
        navItems: [],
      },
      req,
      overrideAccess: true,
    })
  }

  for (const collection of collections) {
    await nextbase.delete({
      collection: collection,
      where: {
        id: {
          exists: true,
        },
      },
      req,
      overrideAccess: true,
    })
  }

  await nextbase.delete({
    collection: 'pages',
    where: {},
    req,
    overrideAccess: true,
  })
  // #endregion

  // #region Users
  nextbase.logger.info(`— Seeding demo author and user...`)

  await nextbase.delete({
    collection: 'users',
    where: {
      email: {
        equals: 'demo-author@nextbasecms.com',
      },
    },
    req,
    overrideAccess: true,
  })

  const demoAuthor = await nextbase.create({
    collection: 'users',
    data: {
      name: 'Demo Author',
      email: 'demo-author@nextbasecms.com',
      password: 'password',
    },
    req,
    overrideAccess: true,
  })

  let demoAuthorID: number | string = demoAuthor.id
  // #endregion

  // #region Media
  nextbase.logger.info(`— Seeding media...`)
  const image1Doc = await nextbase.create({
    collection: 'media',
    data: image1('en'),
    locale: 'en',
    filePath: path.resolve(dirname, 'image-post1.webp'),
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'media',
    id: image1Doc.id,
    data: image1('es'),
    locale: 'es',
    filePath: path.resolve(dirname, 'image-post1.webp'),
    req,
    overrideAccess: true,
  })

  const image2Doc = await nextbase.create({
    collection: 'media',
    locale: 'en',
    data: image2('en'),
    filePath: path.resolve(dirname, 'image-post2.webp'),
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'media',
    id: image2Doc.id,
    data: image2('es'),
    locale: 'es',
    filePath: path.resolve(dirname, 'image-post2.webp'),
    req,
    overrideAccess: true,
  })

  const image3Doc = await nextbase.create({
    collection: 'media',
    locale: 'en',
    data: image2('en'),
    filePath: path.resolve(dirname, 'image-post3.webp'),
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'media',
    id: image3Doc.id,
    data: image2('es'),
    locale: 'es',
    filePath: path.resolve(dirname, 'image-post3.webp'),
    req,
    overrideAccess: true,
  })

  const imageHomeDoc = await nextbase.create({
    collection: 'media',
    locale: 'en',
    data: image2('en'),
    filePath: path.resolve(dirname, 'image-hero1.webp'),
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'media',
    id: imageHomeDoc.id,
    data: image2('es'),
    locale: 'es',
    filePath: path.resolve(dirname, 'image-hero1.webp'),
    req,
    overrideAccess: true,
  })

  let image1ID: number | string = image1Doc.id
  let image2ID: number | string = image2Doc.id
  let image3ID: number | string = image3Doc.id
  let imageHomeID: number | string = imageHomeDoc.id

  if (nextbase.db.defaultIDType === 'text') {
    image1ID = `"${image1Doc.id}"`
    image2ID = `"${image2Doc.id}"`
    image3ID = `"${image3Doc.id}"`
    imageHomeID = `"${imageHomeDoc.id}"`
    demoAuthorID = `"${demoAuthorID}"`
  }
  // #endregion

  // #region Categories
  nextbase.logger.info(`— Seeding categories...`)
  const technologyCategory = await nextbase.create({
    collection: 'categories',
    locale: 'en',
    data: {
      title: 'Technology',
    },
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'categories',
    id: technologyCategory.id,
    locale: 'es',
    data: {
      title: 'Tecnología',
    },
    req,
    overrideAccess: true,
  })

  const newsCategory = await nextbase.create({
    collection: 'categories',
    locale: 'en',
    data: {
      title: 'News',
    },
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'categories',
    id: newsCategory.id,
    locale: 'es',
    data: {
      title: 'Noticias',
    },
    req,
    overrideAccess: true,
  })

  const financeCategory = await nextbase.create({
    collection: 'categories',
    locale: 'en',
    data: {
      title: 'Finance',
    },
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'categories',
    id: financeCategory.id,
    locale: 'es',
    data: {
      title: 'Finanzas',
    },
    req,
    overrideAccess: true,
  })

  const designCategory = await nextbase.create({
    collection: 'categories',
    locale: 'en',
    data: {
      title: 'Design',
    },
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'categories',
    id: designCategory.id,
    locale: 'es',
    data: {
      title: 'Diseño',
    },
    req,
    overrideAccess: true,
  })

  const softwareCategory = await nextbase.create({
    collection: 'categories',
    locale: 'en',
    data: {
      title: 'Software',
    },
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'categories',
    id: softwareCategory.id,
    locale: 'es',
    data: {
      title: 'Software',
    },
    req,
    overrideAccess: true,
  })

  const engineeringCategory = await nextbase.create({
    collection: 'categories',
    locale: 'en',
    data: {
      title: 'Engineering',
    },
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'categories',
    id: engineeringCategory.id,
    locale: 'es',
    data: {
      title: 'Ingeniería',
    },
    req,
    overrideAccess: true,
  })
  // #endregion

  // #region Posts
  nextbase.logger.info(`— Seeding posts...`)

  // Do not create posts with `Promise.all` because we want the posts to be created in order
  // This way we can sort them by `createdAt` or `publishedAt` and they will be in the expected order
  const post1Doc = await nextbase.create({
    collection: 'posts',
    data: JSON.parse(
      JSON.stringify({ ...post1, categories: [technologyCategory.id] })
        .replace(/"\{\{IMAGE_1\}\}"/g, String(image1ID))
        .replace(/"\{\{IMAGE_2\}\}"/g, String(image2ID))
        .replace(/"\{\{AUTHOR\}\}"/g, String(demoAuthorID)),
    ),
    locale: 'en',
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'posts',
    id: post1Doc.id,
    data: JSON.parse(
      JSON.stringify({ ...post1_es, categories: [technologyCategory.id] })
        .replace(/"\{\{IMAGE_1\}\}"/g, String(image1ID))
        .replace(/"\{\{IMAGE_2\}\}"/g, String(image2ID))
        .replace(/"\{\{AUTHOR\}\}"/g, String(demoAuthorID)),
    ),
    locale: 'es',
    req,
    overrideAccess: true,
  })

  const post2Doc = await nextbase.create({
    collection: 'posts',
    data: JSON.parse(
      JSON.stringify({ ...post2, categories: [newsCategory.id] })
        .replace(/"\{\{IMAGE_1\}\}"/g, String(image2ID))
        .replace(/"\{\{IMAGE_2\}\}"/g, String(image3ID))
        .replace(/"\{\{AUTHOR\}\}"/g, String(demoAuthorID)),
    ),
    locale: 'en',
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'posts',
    id: post2Doc.id,
    data: JSON.parse(
      JSON.stringify({ ...post2_es, categories: [newsCategory.id] })
        .replace(/"\{\{IMAGE_1\}\}"/g, String(image2ID))
        .replace(/"\{\{IMAGE_2\}\}"/g, String(image3ID))
        .replace(/"\{\{AUTHOR\}\}"/g, String(demoAuthorID)),
    ),
    locale: 'es',
    req,
    overrideAccess: true,
  })

  const post3Doc = await nextbase.create({
    collection: 'posts',
    data: JSON.parse(
      JSON.stringify({ ...post3, categories: [financeCategory.id] })
        .replace(/"\{\{IMAGE_1\}\}"/g, String(image3ID))
        .replace(/"\{\{IMAGE_2\}\}"/g, String(image1ID))
        .replace(/"\{\{AUTHOR\}\}"/g, String(demoAuthorID)),
    ),
    locale: 'en',
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'posts',
    id: post3Doc.id,
    data: JSON.parse(
      JSON.stringify({ ...post3_es, categories: [financeCategory.id] })
        .replace(/"\{\{IMAGE_1\}\}"/g, String(image3ID))
        .replace(/"\{\{IMAGE_2\}\}"/g, String(image1ID))
        .replace(/"\{\{AUTHOR\}\}"/g, String(demoAuthorID)),
    ),
    locale: 'es',
    req,
    overrideAccess: true,
  })

  // update each post with related posts
  await nextbase.update({
    id: post1Doc.id,
    collection: 'posts',
    data: {
      relatedPosts: [post2Doc.id, post3Doc.id],
    },
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    id: post2Doc.id,
    collection: 'posts',
    data: {
      relatedPosts: [post1Doc.id, post3Doc.id],
    },
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    id: post3Doc.id,
    collection: 'posts',
    data: {
      relatedPosts: [post1Doc.id, post2Doc.id],
    },
    req,
    overrideAccess: true,
  })
  // #endregion

  // #region Pages
  nextbase.logger.info(`— Seeding home page...`)

  const homePage = await nextbase.create({
    collection: 'pages',
    locale: 'en',
    data: JSON.parse(
      JSON.stringify(home('en'))
        .replace(/"\{\{IMAGE_1\}\}"/g, String(imageHomeID))
        .replace(/"\{\{IMAGE_2\}\}"/g, String(image2ID)),
    ),
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'pages',
    id: homePage.id,
    locale: 'es',
    data: JSON.parse(
      JSON.stringify(home('es'))
        .replace(/"\{\{IMAGE_1\}\}"/g, String(imageHomeID))
        .replace(/"\{\{IMAGE_2\}\}"/g, String(image2ID)),
    ),
    req,
    overrideAccess: true,
  })

  nextbase.logger.info(`— Seeding contact form...`)

  const contactForm = await nextbase.create({
    collection: 'forms',
    locale: 'en',
    data: JSON.parse(JSON.stringify(contactFormData('en'))),
    req,
    overrideAccess: true,
  })

  const contactFormData_es = JSON.parse(JSON.stringify(contactFormData('es')))
  await nextbase.update({
    collection: 'forms',
    id: contactForm.id,
    locale: 'es',
    data: {
      redirect: contactFormData_es.redirect,
      title: contactFormData_es.title,
      id: contactForm.id,
      submitButtonLabel: contactFormData_es.submitButtonLabel,
      confirmationType: contactFormData_es.confirmationType,
      createdAt: contactFormData_es.createdAt,
      updatedAt: contactFormData_es.updatedAt,
      confirmationMessage: contactFormData_es.confirmationMessage,
      fields: contactFormData_es.fields?.map((field, index) => ({
        id: contactForm.fields![index].id,
        ...field,
      })),
      emails: contactFormData_es.emails?.map((email, index) => ({
        id: contactForm.emails![index].id,
        ...email,
      })),
    },
    req,
    overrideAccess: true,
  })

  let contactFormID: number | string = contactForm.id

  if (nextbase.db.defaultIDType === 'text') {
    contactFormID = `"${contactFormID}"`
  }

  nextbase.logger.info(`— Seeding contact page...`)

  const contactPage = await nextbase.create({
    collection: 'pages',
    locale: 'en',
    data: JSON.parse(
      JSON.stringify(contactPageData('en')).replace(
        /"\{\{CONTACT_FORM_ID\}\}"/g,
        String(contactFormID),
      ),
    ),
    req,
    overrideAccess: true,
  })
  await nextbase.update({
    collection: 'pages',
    id: contactPage.id,
    locale: 'es',
    data: JSON.parse(
      JSON.stringify(contactPageData('es')).replace(
        /"\{\{CONTACT_FORM_ID\}\}"/g,
        String(contactFormID),
      ),
    ),
    req,
    overrideAccess: true,
  })
  // #endregion

  // #region Globals
  nextbase.logger.info(`— Seeding header...`)

  const header = await nextbase.updateGlobal({
    slug: 'header',
    locale: 'en',
    data: {
      navItems: [
        {
          link: {
            type: 'custom',
            label: 'Home',
            url: '/',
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
    req,
    overrideAccess: true,
  })

  await nextbase.updateGlobal({
    slug: 'header',
    locale: 'es',
    data: {
      navItems: [
        {
          id: header.navItems![0].id,
          link: {
            type: 'custom',
            url: '/',
            label: 'Inicio',
          },
        },
        {
          id: header.navItems![1].id,
          link: {
            type: 'reference',
            reference: {
              relationTo: 'pages',
              value: contactPage.id,
            },
            label: 'Contacto',
          },
        },
      ],
    },
    req,
    overrideAccess: true,
  })

  nextbase.logger.info(`— Seeding footer...`)

  const footer = await nextbase.updateGlobal({
    slug: 'footer',
    locale: 'en',
    data: {
      navItems: [
        {
          link: {
            type: 'custom',
            label: 'Admin',
            url: '/admin',
          },
        },
        {
          link: {
            type: 'custom',
            label: 'Source Code',
            newTab: true,
            url: 'https://example.invalid/nextbase/tree/beta/templates/website',
          },
        },
        {
          link: {
            type: 'custom',
            label: 'Nextbase',
            newTab: true,
            url: 'https://cms.example.invalid/',
          },
        },
      ],
    },
    req,
    overrideAccess: true,
  })
  await nextbase.updateGlobal({
    slug: 'footer',
    locale: 'es',
    data: {
      navItems: [
        {
          id: footer.navItems![0].id,
          link: {
            type: 'custom',
            url: '/admin',
            label: 'Panel',
          },
        },
        {
          id: footer.navItems![1].id,
          link: {
            type: 'custom',
            url: 'https://example.invalid/nextbase/tree/beta/templates/website',
            label: 'Código fuente',
          },
        },
        {
          id: footer.navItems![2].id,
          link: {
            type: 'custom',
            url: 'https://cms.example.invalid/',
            label: 'Nextbase',
          },
        },
      ],
    },
    req,
    overrideAccess: true,
  })
  // #endregion

  nextbase.logger.info('Seeded database successfully!')
}
