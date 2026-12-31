import type { RequestContext as OriginalRequestContext } from 'nextbase'

declare module 'nextbase' {
  // Create a new interface that merges your additional fields with the original one
  export interface RequestContext extends OriginalRequestContext {
    myObject?: string
    // ...
  }
}
