import type { Nextbase } from 'nextbase'

export const mongooseList = ['cosmosdb', 'documentdb', 'firestore', 'mongodb', 'mongodb-atlas']

export function isMongoose(_nextbase?: Nextbase) {
  return _nextbase?.db?.name === 'mongoose' || mongooseList.includes(process.env.NEXTBASE_DATABASE)
}
