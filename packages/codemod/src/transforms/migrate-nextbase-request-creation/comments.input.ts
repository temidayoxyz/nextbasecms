import { createLocalReq } from 'nextbase'

const options: any = { user }
const req = createLocalReq(
  /* options */ options /* after options */,
  // nextbase instance
  nextbase /* after nextbase */,
)
const empty = createLocalReq({ /* empty options */ }, nextbase)
