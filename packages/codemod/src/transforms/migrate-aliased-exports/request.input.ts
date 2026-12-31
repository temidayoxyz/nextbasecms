import { createNextbaseRequest } from '@nextbasecms/next/utilities'
import { createNextbaseRequest as webRequest, unrelated } from '@nextbasecms/next/utilities'

const req = createNextbaseRequest(args)
const aliased = webRequest(args)
