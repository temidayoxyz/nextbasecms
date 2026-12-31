import type { CreateLocalReqOptions as Options, InitReqResult as Result } from 'nextbase'

import { createLocalReq as local, createNextbaseRequest as web } from 'nextbase'

const options: Options = { user }
const req = local(options, nextbase)
const request = web(input, config)
type Context = Result
