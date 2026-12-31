import type { Nextbase, NextbaseRequest } from 'nextbase'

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

export const seed = async (nextbase: Nextbase): Promise<boolean> => {
  nextbase.logger.info('Seeding data for ecommerce...')
  const req = {} as NextbaseRequest

  try {
    const customer = await nextbase.create({
      collection: 'users',
      data: {
        email: 'customer@nextbasecms.com',
        password: 'customer',
      },
      req,
      overrideAccess: true,
    })

    const sizeVariantType = await nextbase.create({
      collection: 'variantTypes',
      data: {
        name: 'size',
        label: 'Size',
      },
      overrideAccess: true,
    })

    const [small, medium, large, xlarge] = await Promise.all(
      sizeVariantOptions.map((option) => {
        return nextbase.create({
          collection: 'variantOptions',
          data: {
            ...option,
            variantType: sizeVariantType.id,
          },
          overrideAccess: true,
        })
      }),
    )

    const colorVariantType = await nextbase.create({
      collection: 'variantTypes',
      data: {
        name: 'color',
        label: 'Color',
      },
      overrideAccess: true,
    })

    const [black, white] = await Promise.all(
      colorVariantOptions.map((option) => {
        return nextbase.create({
          collection: 'variantOptions',
          data: {
            ...option,
            variantType: colorVariantType.id,
          },
          overrideAccess: true,
        })
      }),
    )

    const hoodieProduct = await nextbase.create({
      collection: 'products',
      data: {
        name: 'Hoodie',
        variantTypes: [sizeVariantType.id, colorVariantType.id],
        enableVariants: true,
      },
      overrideAccess: true,
    })

    const hoodieSmallWhite = await nextbase.create({
      collection: 'variants',
      data: {
        product: hoodieProduct.id,
        options: [small!.id, white!.id],
        inventory: 10,
        priceInUSDEnabled: true,
        priceInUSD: 1999,
      },
      overrideAccess: true,
    })

    const hoodieMediumWhite = await nextbase.create({
      collection: 'variants',
      data: {
        product: hoodieProduct.id,
        options: [white!.id, medium!.id],
        inventory: 492,
        priceInUSDEnabled: true,
        priceInUSD: 1999,
      },
      overrideAccess: true,
    })

    const hatProduct = await nextbase.create({
      collection: 'products',
      data: {
        name: 'Hat',
        priceInUSDEnabled: true,
        priceInUSD: 1999,
        priceInEUREnabled: true,
        priceInEUR: 2599,
      },
      overrideAccess: true,
    })

    const pendingPaymentRecord = await nextbase.create({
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
      },
      overrideAccess: true,
    })

    const succeededPaymentRecord = await nextbase.create({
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
      },
      overrideAccess: true,
    })

    return true
  } catch (err) {
    console.error(err)
    return false
  }
}
