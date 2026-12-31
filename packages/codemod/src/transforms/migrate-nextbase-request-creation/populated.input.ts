import { createLocalReq, type CreateLocalReqOptions } from 'nextbase'

const options: CreateLocalReqOptions = { user }
const req = await createLocalReq(options, nextbase)
