import type { NextbaseHandler } from 'nextbase'

export const customEndpointHandler: NextbaseHandler = () => {
  return Response.json({ message: 'Hello from custom endpoint' })
}
