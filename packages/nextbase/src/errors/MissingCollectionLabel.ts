import { APIError } from './APIError.js'

export class MissingCollectionLabel extends APIError {
  constructor() {
    super('nextbase.config.collection object is missing label')
    this.name = 'MissingCollectionLabel'
  }
}
