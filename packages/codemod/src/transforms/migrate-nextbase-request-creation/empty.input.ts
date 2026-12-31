import { createLocalReq, createNextbaseRequest, type InitReqResult } from 'nextbase'

const req = await createLocalReq({}, nextbase)
const web = createNextbaseRequest(request, config)
type Context = InitReqResult
