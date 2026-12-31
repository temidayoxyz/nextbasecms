import { initReq, type InitReqArgs, type InitReqCache, type InitReqPartialResult } from 'nextbase/internal'
import { initReq as initialize, type InitReqArgs as Args } from 'nextbase/internal'

const context = initReq(args as InitReqArgs)
const aliased = initialize(args as Args)
type Cache = InitReqCache
type PartialContext = InitReqPartialResult
