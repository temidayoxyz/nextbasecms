import { APIError } from 'nextbase'

export const subscriptionCreatedOrUpdated = async (args) => {
  const {
    event,
    nextbase,
    // stripe,
    // stripeConfig
  } = args

  const customerStripeID = event.data.object.customer

  nextbase.logger.info(
    `🪝 A new subscription was created or updated in Stripe on customer ID: ${customerStripeID}, syncing to Nextbase...`,
  )

  const { id: eventID, plan, status: subscriptionStatus } = event.data.object

  let nextbaseProductID

  // First lookup the product in Nextbase
  try {
    nextbase.logger.info(`- Looking up existing Nextbase product with Stripe ID: ${plan.product}...`)

    const productQuery = await nextbase.find({
      collection: 'products',
      depth: 0,
      where: {
        stripeID: {
          equals: plan.product,
        },
      },
      overrideAccess: true,
    })

    nextbaseProductID = productQuery.docs?.[0]?.id

    if (nextbaseProductID) {
      nextbase.logger.info(
        `- Found existing product with Stripe ID: ${plan.product}. Creating relationship...`,
      )
    }
  } catch (error: any) {
    nextbase.logger.error(`Error finding product ${error?.message}`)
  }

  // Now look up the customer in Nextbase
  try {
    nextbase.logger.info(
      `- Looking up existing Nextbase customer with Stripe ID: ${customerStripeID}.`,
    )

    const customerReq: any = await nextbase.find({
      collection: 'customers',
      depth: 0,
      where: {
        stripeID: customerStripeID,
      },
      overrideAccess: true,
    })

    const foundCustomer = customerReq.docs[0]

    if (foundCustomer) {
      nextbase.logger.info(`- Found existing customer, now updating.`)

      const subscriptions = foundCustomer.subscriptions || []

      const indexOfSubscription = subscriptions.findIndex(
        ({ stripeSubscriptionID }) => stripeSubscriptionID === eventID,
      )

      if (indexOfSubscription > -1) {
        nextbase.logger.info(`- Subscription already exists, now updating.`)
        // update existing subscription
        subscriptions[indexOfSubscription] = {
          product: nextbaseProductID,
          status: subscriptionStatus,
          stripeProductID: plan.product,
        }
      } else {
        nextbase.logger.info(`- This is a new subscription, now adding.`)
        // create new subscription
        subscriptions.push({
          product: nextbaseProductID,
          status: subscriptionStatus,
          stripeProductID: plan.product,
          stripeSubscriptionID: eventID,
        })
      }

      try {
        await nextbase.update({
          id: foundCustomer.id,
          collection: 'customers',
          data: {
            skipSync: true,
            subscriptions,
          },
          overrideAccess: true,
        })

        nextbase.logger.info(`✅ Successfully updated subscription.`)
      } catch (error) {
        nextbase.logger.error(`- Error updating subscription: ${error}`)
      }
    } else {
      nextbase.logger.info(`- No existing customer found, cannot update subscription.`)
    }
  } catch (error) {
    new APIError(
      `Error looking up customer with Stripe ID: '${customerStripeID}': ${error?.message}`,
    )
  }
}
