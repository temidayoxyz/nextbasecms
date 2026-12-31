import { createNextbaseRequestFromWebRequest as createNextbaseRequest, createNextbaseRequestFromWebRequest as webRequest } from 'nextbase'
import { unrelated } from '@nextbasecms/next/utilities'

const req = createNextbaseRequest(args)
const aliased = webRequest(args)
