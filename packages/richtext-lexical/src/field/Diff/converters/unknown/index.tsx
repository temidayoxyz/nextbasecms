import type { LexicalNode } from 'lexical'
import type { NextbaseRequest } from 'nextbase'

import { type I18nClient } from '@nextbasecms/translations'

import './index.css'

import { createHash } from 'crypto'

import type { HTMLConvertersAsync } from '../../../../features/converters/lexicalToHtml/async/types.js'
import type { SerializedBlockNode } from '../../../../types/nodeTypes.js'

const baseClass = 'lexical-unknown-diff'

export const UnknownDiffHTMLConverterAsync: (args: {
  i18n: I18nClient
  req: NextbaseRequest
}) => HTMLConvertersAsync<LexicalNode> = ({ i18n, req }) => {
  return {
    unknown: async ({ node, providedCSSString }) => {
      const ReactDOMServer = (await import('react-dom/server')).default

      // hash fields to ensure they are diffed if they change
      const nodeFieldsHash = createHash('sha256')
        .update(JSON.stringify(node ?? {}))
        .digest('hex')

      let nodeType = node.type

      let nodeTypeSpecifier: null | string = null

      if (node.type === 'block') {
        nodeTypeSpecifier = (node as SerializedBlockNode).fields.blockType
        nodeType = 'Block'
      } else if (node.type === 'inlineBlock') {
        nodeTypeSpecifier = (node as SerializedBlockNode).fields.blockType
        nodeType = 'InlineBlock'
      }

      const JSX = (
        <div
          className={`${baseClass}${providedCSSString}`}
          data-enable-match="true"
          data-fields-hash={`${nodeFieldsHash}`}
        >
          {nodeTypeSpecifier && (
            <span className={`${baseClass}__specifier`}>{nodeTypeSpecifier}&nbsp;</span>
          )}
          <span>{nodeType}</span>
          <div className={`${baseClass}__meta`}>
            <br />
          </div>
        </div>
      )

      // Render to HTML
      const html = ReactDOMServer.renderToStaticMarkup(JSX)

      return html
    },
  }
}
