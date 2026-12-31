import { LinkHTMLConverter as LinkConverter } from '@nextbasecms/richtext-lexical/html'
import { LinkHTMLConverterAsync } from '@nextbasecms/richtext-lexical/html-async'

const internalDocToHref = ({ linkNode }) => `/${linkNode.fields.doc?.value.slug}`

export const syncConverters = {
  ...LinkConverter({
    internalDocToHref,
  }),
}

export const asyncConverters = {
  ...LinkHTMLConverterAsync({
    internalDocToHref,
  }),
}
