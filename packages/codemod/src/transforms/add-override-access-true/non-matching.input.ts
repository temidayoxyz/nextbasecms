import { findOperation, updateOperation } from 'nextbase'

// Internal operations: a missing value means `false` here, so inserting `true`
// would disable access control on every REST and GraphQL request.
const internalFind = await findOperation({
  collection,
  req,
})

const internalUpdate = await updateOperation({
  collection,
  data: { title: 'hello' },
  req,
})

// Already required in Nextbase 3 — never touched.
const reset = await nextbase.resetPassword({
  collection: 'users',
  data: { password: 'x', token: 'y' },
})

// No overrideAccess option exists on these.
const authed = await nextbase.auth({
  headers: req.headers,
})

const verified = await nextbase.verifyEmail({
  collection: 'users',
  token: 'y',
})

// A spread may already carry the property. The transform must not guess.
const spread = await nextbase.find({
  ...baseArgs,
})

// Not a Nextbase receiver.
const elsewhere = await someService.find({
  collection: 'posts',
})

// Not an object literal argument.
const forwarded = await nextbase.find(buildArgs())
