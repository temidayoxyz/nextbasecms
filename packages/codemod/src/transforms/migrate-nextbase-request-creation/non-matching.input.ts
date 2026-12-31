import { createLocalReq, initReq, type InitReqResult } from 'unrelated'
import { unrelated } from 'nextbase'

const req=createLocalReq({},nextbase);
const context = initReq(args)
type Result = InitReqResult
