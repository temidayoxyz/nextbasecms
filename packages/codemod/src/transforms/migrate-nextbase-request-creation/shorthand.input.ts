import { createNextbaseRequest } from 'nextbase'
import { initReq } from 'nextbase/internal'

const handlers = { createNextbaseRequest, initReq }
const requestKey: string = 'createNextbaseRequest'
const contextKey: string = 'initReq'
handlers[requestKey](args)
handlers[contextKey](args)
