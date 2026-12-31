import { APIError } from 'nextbase'

export const subscriptionDeleted = async (args) => {
  const {
    event,
    nextbase,
    // stripe,
    // stripeConfig
  } = args

  const customerStripeID = event.data.object.customer

  nextbase.logger.info(
    `🪝 A new subscription was deleted in Stripe on customer ID: ${customerStripeID}, deleting from Nextbase...`,
  )

  const {
    id: eventID,
    // plan
  } = event.data.object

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
        delete subscriptions[indexOfSubscription]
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

        nextbase.logger.info(`✅ Successfully deleted subscription.`)
      } catch (error) {
        nextbase.logger.error(`- Error deleting subscription: ${error}`)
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
