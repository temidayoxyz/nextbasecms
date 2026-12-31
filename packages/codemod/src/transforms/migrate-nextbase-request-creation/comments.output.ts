import { createNextbaseRequest } from 'nextbase'

const options: any = { user }
const req = createNextbaseRequest({
  /* options */  /* after options */
  // nextbase instance
  nextbase: nextbase /* after nextbase */, get context() { return options.context }, get depth() { return options.depth }, get fallbackLocale() { return options.fallbackLocale }, get locale() { return options.locale }, get req() { return options.req }, get urlSuffix() { return options.urlSuffix }, get user() { return options.user },
})
const empty = createNextbaseRequest({ /* empty options */  nextbase: nextbase })
