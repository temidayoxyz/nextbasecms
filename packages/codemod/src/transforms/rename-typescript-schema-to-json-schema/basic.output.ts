import type { Field } from 'nextbase'

export const tags: Field = {
  name: 'tags',
  type: 'json',
  jsonSchema: [() => ({ type: 'array', items: { type: 'string' } })],
}

export const fields: Field[] = [
  {
    name: 'meta',
    type: 'json',
    jsonSchema: [() => ({ type: 'object' })],
  },
]
