import { createNextbaseRequestFromWebRequest } from 'nextbase'
import { initAdminContext } from 'nextbase/internal'

const handlers = { createNextbaseRequest: createNextbaseRequestFromWebRequest, initReq: initAdminContext }
const requestKey: string = 'createNextbaseRequest'
const contextKey: string = 'initReq'
handlers[requestKey](args)
handlers[contextKey](args)
