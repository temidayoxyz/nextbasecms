import type { CollectionSlug, Nextbase, Config as NextbaseConfig, NextbaseRequest } from 'nextbase'
import type Stripe from 'stripe'

export type StripeWebhookHandler<T = any> = (args: {
  config: NextbaseConfig
  event: T
  nextbase: Nextbase
  pluginConfig?: StripePluginConfig
  req: NextbaseRequest
  stripe: Stripe
}) => Promise<void> | void

export type StripeWebhookHandlers = {
  [webhookName: string]: StripeWebhookHandler
}

export type FieldSyncConfig = {
  fieldPath: string
  stripeProperty: string
}

export type SyncConfig = {
  collection: CollectionSlug
  fields: FieldSyncConfig[]
  stripeResourceType: 'customers' | 'products' // TODO: get this from Stripe types
  stripeResourceTypeSingular: 'customer' | 'product' // TODO: there must be a better way to do this
}

export type StripeRESTAccess = (args: { req: NextbaseRequest }) => boolean | Promise<boolean>

export type StripeRESTConfig = {
  access?: StripeRESTAccess
  allowedMethods: readonly string[]
}

export type StripePluginConfig = {
  isTestKey?: boolean
  logs?: boolean
  rest?: StripeRESTConfig
  stripeSecretKey: string
  stripeWebhooksEndpointSecret?: string
  sync?: SyncConfig[]
  webhooks?: StripeWebhookHandler | StripeWebhookHandlers
}

export type SanitizedStripePluginConfig = {
  rest?: StripeRESTConfig
  sync: SyncConfig[]
} & Omit<StripePluginConfig, 'rest' | 'sync'>

export type StripeProxy = (args: {
  stripeArgs: any[]
  stripeMethod: string
  stripeSecretKey: string
}) => Promise<{
  data?: any
  message?: string
  status: number
}>
