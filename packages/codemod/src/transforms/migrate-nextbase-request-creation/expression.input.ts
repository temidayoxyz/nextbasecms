import { createLocalReq } from 'nextbase'

const req = await createLocalReq(getOptions(), nextbase)
const conditional = createLocalReq(enabled ? first : second, nextbase)
const nested = createLocalReq({ req: await createLocalReq({}, nextbase) }, nextbase)
