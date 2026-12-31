# Nextbase Cloud Plugin

This is the official Nextbase Cloud plugin that connects your Nextbase CMS instance to the resources that Nextbase Cloud provides.

## File storage

Nextbase Cloud gives you S3 file storage backed by Cloudflare as a CDN, and this plugin extends Nextbase CMS so that all of your media will be stored in S3 rather than locally.

## Email delivery

Nextbase Cloud provides an email delivery service out-of-the-box for all Nextbase Cloud customers. Powered by [Resend](https://resend.com).

## Upload caching

Nextbase Cloud provides a caching for all upload collections by default through Cloudflare's CDN.

## How to use

Add the plugin to your Nextbase CMS config

`yarn add @nextbasecms/nextbase-cloud`

```ts
import { nextbaseCloudPlugin } from '@nextbasecms/nextbase-cloud'
import { buildConfig } from 'nextbase'

export default buildConfig({
  plugins: [nextbaseCloudPlugin()],
  // rest of config
})
```

NOTE: If your Nextbase CMS config already has an email with transport, this will take precedence over Nextbase Cloud's email service.

### From Domain

After configuring, ensure that the `from` email address is from a domain you have access to. Nextbase Cloud will automatically give you permissions to use your deployed domain with the value available in `process.env.NEXTBASE_CLOUD_DEFAULT_DOMAIN`. If you have custom domains, your custom domains will also be whitelisted. Attempting to send from a domain you do not have access to will not succeed.

### Optional configuration

If you wish to opt-out of any Nextbase CMS cloud features, the plugin also accepts options to do so.

```ts
nextbaseCloudPlugin({
  storage: false, // Disable file storage
  email: false, // Disable email delivery
  uploadCaching: false, // Disable upload caching
})
```

#### Upload Caching Configuration

If you wish to configure upload caching on a per-collection basis, you can do so by passing in a keyed object of collection names. By default, all collections will be cached for 24 hours (86400 seconds). The cache is invalidated when an item is updated or deleted.

```ts
nextbaseCloudPlugin({
  uploadCaching: {
    maxAge: 604800, // Override default maxAge for all collections
    collection1Slug: {
      maxAge: 10, // Collection-specific maxAge, takes precedence over others
    },
    collection2Slug: {
      enabled: false, // Disable caching for this collection
    },
  },
})
```

### Accessing File Storage from Local Environment

This plugin works off of a specific set of environment variables in order to access your file resources. The following values must be set in your local environment in order to access your file resources:

```txt
NEXTBASE_CLOUD=true
NEXTBASE_CLOUD_ENVIRONMENT=prod
NEXTBASE_CLOUD_COGNITO_USER_POOL_CLIENT_ID=
NEXTBASE_CLOUD_COGNITO_USER_POOL_ID=
NEXTBASE_CLOUD_COGNITO_IDENTITY_POOL_ID=
NEXTBASE_CLOUD_PROJECT_ID=
NEXTBASE_CLOUD_BUCKET=
NEXTBASE_CLOUD_BUCKET_REGION=
NEXTBASE_CLOUD_COGNITO_PASSWORD=
```

## Future enhancements

### API CDN

In the future, this plugin will also ship with a way to dynamically cache API requests as well as purge them whenever a resource is updated.

## When it executes

This plugin will only execute if the required environment variables set by Nextbase Cloud are in place. If they are not, the plugin will not execute and your Nextbase CMS instance will behave as normal.
