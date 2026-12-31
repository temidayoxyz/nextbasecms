import { createNextbaseRequest, createNextbaseRequestFromWebRequest, type AdminContext } from 'nextbase'

const req = await createNextbaseRequest({ nextbase: nextbase })
const web = createNextbaseRequestFromWebRequest(request, config)
type Context = AdminContext
