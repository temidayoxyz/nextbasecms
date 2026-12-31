import { createLocalReq, createLocalReq as optional, createLocalReq as spread, createLocalReq as indirect } from 'nextbase'

const safe = createLocalReq({}, nextbase)
const wrong = createLocalReq(options)
const maybe = optional?.({}, nextbase)
const variadic = spread(...args, nextbase)
const callback = indirect
const viaCall = indirect.call(null, {}, nextbase)
