import { createLocalReq } from 'nextbase'

const req = createLocalReq({}, nextbase)
function unrelated(createLocalReq: Function) {
  return createLocalReq({}, nextbase)
}
