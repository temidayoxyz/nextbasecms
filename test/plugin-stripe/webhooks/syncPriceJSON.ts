export const syncPriceJSON = async (args) => {
  const { event, nextbase, stripe } = args

  const customerStripeID = event.data.object.customer

  nextbase.logger.info(
    `🪝 A price was created or updated in Stripe on customer ID: ${customerStripeID}, syncing price JSON to Nextbase...`,
  )

  const { id: eventID, default_price } = event.data.object

  let nextbaseProductID

  // First lookup the product in Nextbase
  try {
    nextbase.logger.info(`- Looking up existing Nextbase product with Stripe ID: ${eventID}...`)

    const productQuery = await nextbase.find({
      collection: 'products',
      where: {
        stripeID: {
          equals: eventID,
        },
      },
      overrideAccess: true,
    })

    nextbaseProductID = productQuery.docs?.[0]?.id

    if (nextbaseProductID) {
      nextbase.logger.info(
        `- Found existing product with Stripe ID: ${eventID}, saving price JSON...`,
      )
    }
  } catch (error: any) {
    nextbase.logger.error(`Error finding product ${error?.message}`)
  }

  try {
    const stripePrice = await stripe.prices.retrieve(default_price)

    await nextbase.update({
      id: nextbaseProductID,
      collection: 'products',
      data: {
        price: {
          stripeJSON: JSON.stringify(stripePrice),
        },
        skipSync: true,
      },
      overrideAccess: true,
    })

    nextbase.logger.info(`✅ Successfully updated product price.`)
  } catch (error) {
    nextbase.logger.error(`- Error updating product price: ${error}`)
  }
}
