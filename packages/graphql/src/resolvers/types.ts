import type { NextbaseRequest, SelectType } from 'nextbase'

export type Context = {
  headers: {
    [key: string]: string
  }
  req: NextbaseRequest
  select: SelectType
}
