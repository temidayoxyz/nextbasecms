import { createLocalReq } from 'nextbase'

const options = { user: 'old' }
const newUser = 'new'
const nextbase = {}
const safe = createLocalReq({}, nextbase)
globalThis.observed = createLocalReq(options, (options.user = newUser, nextbase)).user
