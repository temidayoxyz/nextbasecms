import { createNextbaseRequest } from 'nextbase'

const req = createNextbaseRequest({ nextbase: nextbase })
function unrelated(createLocalReq: Function) {
  return createLocalReq({}, nextbase)
}
