import type { CollectionSlug, GlobalSlug, Nextbase, NextbaseRequest } from 'nextbase'

import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { contactFormData } from './contact-form'
import { contactPageData } from './contact-page'
import { productHatData } from './product-hat'
import { productTshirtData, productTshirtVariant } from './product-tshirt'
import { homePageData } from './home'
import { imageHatData } from './image-hat'
import { imageTshirtBlackData } from './image-tshirt-black'
import { imageTshirtWhiteData } from './image-tshirt-white'
import { imageHero1Data } from './image-hero-1'
import type { Address, Transaction, VariantOption } from '@/nextbase-types'

const collections: CollectionSlug[] = [
  'categories',
  'media',
  'pages',
  'products',
  'forms',
  'form-submissions',
  'variants',
  'variantOptions',
  'variantTypes',
  'carts',
  'transactions',
  'addresses',
  'orders',
]

const categories = ['Accessories', 'T-Shirts', 'Hats']

const sizeVariantOptions = [
  { label: 'Small', value: 'small' },
  { label: 'Medium', value: 'medium' },
  { label: 'Large', value: 'large' },
  { label: 'X Large', value: 'xlarge' },
]

const colorVariantOptions = [
  { label: 'Black', value: 'black' },
  { label: 'White', value: 'white' },
]

const globals = ['header', 'footer'] as const satisfies GlobalSlug[]

const baseAddressUSData: Transaction['billingAddress'] = {
  title: 'Dr.',
  firstName: 'Otto',
  lastName: 'Octavius',
  phone: '1234567890',
  company: 'Oscorp',
  addressLine1: '123 Main St',
  addressLine2: 'Suite 100',
  city: 'New York',
  state: 'NY',
  postalCode: '10001',
  country: 'US',
}

const baseAddressUKData: Transaction['billingAddress'] = {
  title: 'Mr.',
  firstName: 'Oliver',
  lastName: 'Twist',
  phone: '1234567890',
  addressLine1: '48 Great Portland St',
  city: 'London',
  postalCode: 'W1W 7ND',
  country: 'GB',
}

export class StoreAlreadyInitialized extends Error {}

export const seed = async ({
  nextbase,
  req,
}: {
  nextbase: Nextbase
  req: NextbaseRequest
}): Promise<void> => {
  const user = req.user
  if (!user || user.collection !== 'users' || !user.roles?.includes('admin')) {
    throw Error('Store setup requires an administrator.')
  }
  const access = { overrideAccess: false, req, user } as const
  for (const collection of collections) {
    const result = await nextbase.count({ collection, ...access })
    if (result.totalDocs) throw new StoreAlreadyInitialized(collection)
  }
  for (const slug of globals) {
    const global = await nextbase.findGlobal({ slug, depth: 0, ...access })
    if (global.navItems?.length) throw new StoreAlreadyInitialized(slug)
  }
  const imagePath = (name: string) => resolve(process.cwd(), 'src/endpoints/seed', name)
  const [
    customer,
    imageHat,
    imageTshirtBlack,
    imageTshirtWhite,
    imageHero,
    accessoriesCategory,
    tshirtsCategory,
    hatsCategory,
  ] = await Promise.all([
    nextbase.create({
      collection: 'users',
      data: {
        name: 'Customer',
        email: 'customer@example.com',
        password: randomUUID(),
        roles: ['customer'],
      },
      ...access,
    }),
    nextbase.create({
      collection: 'media',
      data: imageHatData,
      filePath: imagePath('hat-logo.png'),
      ...access,
    }),
    nextbase.create({
      collection: 'media',
      data: imageTshirtBlackData,
      filePath: imagePath('tshirt-black.png'),
      ...access,
    }),
    nextbase.create({
      collection: 'media',
      data: imageTshirtWhiteData,
      filePath: imagePath('tshirt-white.png'),
      ...access,
    }),
    nextbase.create({
      collection: 'media',
      data: imageHero1Data,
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

  nextbase.logger.info(`— Seeding variant types and options...`)

  const sizeVariantType = await nextbase.create({
    collection: 'variantTypes',
    data: {
      name: 'size',
      label: 'Size',
    },
    ...access,
  })

  const sizeVariantOptionsResults: VariantOption[] = []

  for (const option of sizeVariantOptions) {
    const result = await nextbase.create({
      collection: 'variantOptions',
      data: {
        ...option,
        variantType: sizeVariantType.id,
      },
      ...access,
    })
    sizeVariantOptionsResults.push(result)
  }

  const [small, medium, large, xlarge] = sizeVariantOptionsResults

  const colorVariantType = await nextbase.create({
    collection: 'variantTypes',
    data: {
      name: 'color',
      label: 'Color',
    },
    ...access,
  })

  const [black, white] = await Promise.all(
    colorVariantOptions.map((option) => {
      return nextbase.create({
        collection: 'variantOptions',
        data: {
          ...option,
          variantType: colorVariantType.id,
        },
        ...access,
      })
    }),
  )

  nextbase.logger.info(`— Seeding products...`)

  const productHat = await nextbase.create({
    collection: 'products',
    depth: 0,
    data: productHatData({
      galleryImage: imageHat,
      metaImage: imageHat,
      variantTypes: [colorVariantType],
      categories: [hatsCategory],
      relatedProducts: [],
    }),
    ...access,
  })

  const productTshirt = await nextbase.create({
    collection: 'products',
    depth: 0,
    data: productTshirtData({
      galleryImages: [
        { image: imageTshirtBlack, variantOption: black },
        { image: imageTshirtWhite, variantOption: white },
      ],
      metaImage: imageTshirtBlack,
      contentImage: imageHero,
      variantTypes: [colorVariantType, sizeVariantType],
      categories: [tshirtsCategory],
      relatedProducts: [productHat],
    }),
    ...access,
  })

  let hoodieID: number | string = productTshirt.id

  if (nextbase.db.defaultIDType === 'text') {
    hoodieID = `"${hoodieID}"`
  }

  const [
    smallTshirtHoodieVariant,
    mediumTshirtHoodieVariant,
    largeTshirtHoodieVariant,
    xlargeTshirtHoodieVariant,
  ] = await Promise.all(
    [small, medium, large, xlarge].map((variantOption) =>
      nextbase.create({
        collection: 'variants',
        depth: 0,
        data: productTshirtVariant({
          product: productTshirt,
          variantOptions: [variantOption, white],
        }),
        ...access,
      }),
    ),
  )

  await Promise.all(
    [small, medium, large, xlarge].map((variantOption) =>
      nextbase.create({
        collection: 'variants',
        depth: 0,
        data: productTshirtVariant({
          product: productTshirt,
          variantOptions: [variantOption, black],
          ...(variantOption.value === 'medium' ? { inventory: 0 } : {}),
        }),
        ...access,
      }),
    ),
  )

  nextbase.logger.info(`— Seeding contact form...`)

  const contactForm = await nextbase.create({
    collection: 'forms',
    depth: 0,
    data: contactFormData(),
    ...access,
  })

  nextbase.logger.info(`— Seeding pages...`)

  const [_, contactPage] = await Promise.all([
    nextbase.create({
      collection: 'pages',
      depth: 0,
      data: homePageData({
        contentImage: imageHero,
        metaImage: imageHat,
      }),
      ...access,
    }),
    nextbase.create({
      collection: 'pages',
      depth: 0,
      data: contactPageData({
        contactForm: contactForm,
      }),
      ...access,
    }),
  ])

  nextbase.logger.info(`— Seeding addresses...`)

  const customerUSAddress = await nextbase.create({
    collection: 'addresses',
    depth: 0,
    data: {
      customer: customer.id,
      ...(baseAddressUSData as Address),
    },
    ...access,
  })

  const customerUKAddress = await nextbase.create({
    collection: 'addresses',
    depth: 0,
    data: {
      customer: customer.id,
      ...(baseAddressUKData as Address),
    },
    ...access,
  })

  nextbase.logger.info(`— Seeding transactions...`)

  const pendingTransaction = await nextbase.create({
    collection: 'transactions',
    data: {
      currency: 'USD',
      customer: customer.id,
      paymentMethod: 'stripe',
      stripe: {
        customerID: 'cus_123',
        paymentIntentID: 'pi_123',
      },
      status: 'pending',
      billingAddress: baseAddressUSData,
    },
    ...access,
  })

  const succeededTransaction = await nextbase.create({
    collection: 'transactions',
    data: {
      currency: 'USD',
      customer: customer.id,
      paymentMethod: 'stripe',
      stripe: {
        customerID: 'cus_123',
        paymentIntentID: 'pi_123',
      },
      status: 'succeeded',
      billingAddress: baseAddressUSData,
    },
    ...access,
  })

  let succeededTransactionID: number | string = succeededTransaction.id

  if (nextbase.db.defaultIDType === 'text') {
    succeededTransactionID = `"${succeededTransactionID}"`
  }

  nextbase.logger.info(`— Seeding carts...`)

  // This cart is open as it's created now
  const openCart = await nextbase.create({
    collection: 'carts',
    data: {
      customer: customer.id,
      currency: 'USD',
      items: [
        {
          product: productTshirt.id,
          variant: mediumTshirtHoodieVariant.id,
          quantity: 1,
        },
      ],
    },
    ...access,
  })

  const oldTimestamp = new Date('2023-01-01T00:00:00Z').toISOString()

  // Cart is abandoned because it was created long in the past
  const abandonedCart = await nextbase.create({
    collection: 'carts',
    data: {
      currency: 'USD',
      createdAt: oldTimestamp,
      items: [
        {
          product: productHat.id,
          quantity: 1,
        },
      ],
    },
    ...access,
  })

  // Cart is purchased because it has a purchasedAt date
  const completedCart = await nextbase.create({
    collection: 'carts',
    data: {
      customer: customer.id,
      currency: 'USD',
      purchasedAt: new Date().toISOString(),
      subtotal: 7499,
      items: [
        {
          product: productTshirt.id,
          variant: smallTshirtHoodieVariant.id,
          quantity: 1,
        },
        {
          product: productTshirt.id,
          variant: mediumTshirtHoodieVariant.id,
          quantity: 1,
        },
      ],
    },
    ...access,
  })

  let completedCartID: number | string = completedCart.id

  if (nextbase.db.defaultIDType === 'text') {
    completedCartID = `"${completedCartID}"`
  }

  nextbase.logger.info(`— Seeding orders...`)

  const orderInCompleted = await nextbase.create({
    collection: 'orders',
    data: {
      amount: 7499,
      currency: 'USD',
      customer: customer.id,
      shippingAddress: baseAddressUSData,
      items: [
        {
          product: productTshirt.id,
          variant: smallTshirtHoodieVariant.id,
          quantity: 1,
        },
        {
          product: productTshirt.id,
          variant: mediumTshirtHoodieVariant.id,
          quantity: 1,
        },
      ],
      status: 'completed',
      transactions: [succeededTransaction.id],
    },
    ...access,
  })

  const orderInProcessing = await nextbase.create({
    collection: 'orders',
    data: {
      amount: 7499,
      currency: 'USD',
      customer: customer.id,
      shippingAddress: baseAddressUSData,
      items: [
        {
          product: productTshirt.id,
          variant: smallTshirtHoodieVariant.id,
          quantity: 1,
        },
        {
          product: productTshirt.id,
          variant: mediumTshirtHoodieVariant.id,
          quantity: 1,
        },
      ],
      status: 'processing',
      transactions: [succeededTransaction.id],
    },
    ...access,
  })

  nextbase.logger.info(`— Seeding globals...`)

  await Promise.all([
    nextbase.updateGlobal({
      slug: 'header',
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
              type: 'custom',
              label: 'Shop',
              url: '/shop',
            },
          },
          {
            link: {
              type: 'custom',
              label: 'Account',
              url: '/account',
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
              url: '/admin',
            },
          },
          {
            link: {
              type: 'custom',
              label: 'Find my order',
              url: '/find-order',
            },
          },
          {
            link: {
              type: 'custom',
              label: 'Shop',
              url: '/shop',
            },
          },
          {
            link: {
              type: 'custom',
              label: 'Sign in',
              url: '/login',
            },
          },
        ],
      },
      ...access,
    }),
  ])

  nextbase.logger.info('Seeded database successfully!')
}
