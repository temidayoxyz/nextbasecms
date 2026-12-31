import { createNextbaseRequest, type CreateNextbaseRequestArgs } from 'nextbase'

const options: Omit<CreateNextbaseRequestArgs, 'nextbase'> = { user }
const req = await createNextbaseRequest({ nextbase: nextbase, get context() { return options.context }, get depth() { return options.depth }, get fallbackLocale() { return options.fallbackLocale }, get locale() { return options.locale }, get req() { return options.req }, get urlSuffix() { return options.urlSuffix }, get user() { return options.user } })
