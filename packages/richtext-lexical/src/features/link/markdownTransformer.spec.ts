import { createHeadlessEditor } from '@lexical/headless'
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical'
import { describe, expect, it } from 'vitest'

import { $convertToMarkdownString } from '@lexical/markdown'
import { AutoLinkNode } from './nodes/AutoLinkNode.js'
import { $createLinkNode, LinkNode } from './nodes/LinkNode.js'
import { NEXTBASE_LINK, createNextbaseLinkTransformer } from './markdownTransformer.js'

function createEditor() {
  return createHeadlessEditor({ nodes: [LinkNode, AutoLinkNode] })
}

function toMarkdown(setupFn: () => void, transformer = NEXTBASE_LINK): string {
  const editor = createEditor()
  editor.update(setupFn, { discrete: true })
  let markdown = ''
  editor.getEditorState().read(() => {
    markdown = $convertToMarkdownString([transformer])
  })
  return markdown
}

describe('createNextbaseLinkTransformer', () => {
  describe('custom links', () => {
    it('should export a custom link with its url', () => {
      const markdown = toMarkdown(() => {
        const link = $createLinkNode({
          fields: { linkType: 'custom', url: 'https://cms.example.invalid', newTab: false, doc: null },
        })
        link.append($createTextNode('Nextbase'))
        $getRoot().append($createParagraphNode().append(link))
      })

      expect(markdown).toBe('[Nextbase](https://cms.example.invalid)')
    })

    it('should export a custom link that opens in a new tab', () => {
      // newTab is a Nextbase field — markdown has no equivalent, so it is intentionally dropped
      const markdown = toMarkdown(() => {
        const link = $createLinkNode({
          fields: { linkType: 'custom', url: 'https://cms.example.invalid', newTab: true, doc: null },
        })
        link.append($createTextNode('Nextbase'))
        $getRoot().append($createParagraphNode().append(link))
      })

      expect(markdown).toBe('[Nextbase](https://cms.example.invalid)')
    })

    it('should produce an empty href when url is null or undefined', () => {
      const markdownNull = toMarkdown(() => {
        const link = $createLinkNode({
          fields: { linkType: 'custom', url: null as unknown as string, newTab: false, doc: null },
        })
        link.append($createTextNode('Broken'))
        $getRoot().append($createParagraphNode().append(link))
      })

      const markdownUndefined = toMarkdown(() => {
        const link = $createLinkNode({
          fields: { linkType: 'custom', newTab: false, doc: null },
        })
        link.append($createTextNode('Broken'))
        $getRoot().append($createParagraphNode().append(link))
      })

      expect(markdownNull).toBe('[Broken]()')
      expect(markdownUndefined).toBe('[Broken]()')
    })
  })

  describe('internal links', () => {
    it('should export an empty href when the link has no frontend URL', () => {
      const markdown = toMarkdown(() => {
        const link = $createLinkNode({
          fields: {
            linkType: 'internal',
            doc: { relationTo: 'pages', value: { id: '1', slug: 'about' } },
            newTab: false,
          },
        })
        link.append($createTextNode('About'))
        $getRoot().append($createParagraphNode().append(link))
      })

      expect(markdown).toBe('[About]()')
    })

    it('should export the frontend URL of internal links', () => {
      const markdown = toMarkdown(() => {
        const link = $createLinkNode({
          fields: {
            linkType: 'internal',
            doc: { frontendURL: '/about', relationTo: 'pages', value: { id: '1', slug: 'about' } },
            newTab: false,
          },
        })
        link.append($createTextNode('About'))
        $getRoot().append($createParagraphNode().append(link))
      })

      expect(markdown).toBe('[About](/about)')
    })
  })

  describe('NEXTBASE_LINK (static export)', () => {
    it('should behave identically to createNextbaseLinkTransformer() with no args', () => {
      const setup = () => {
        const link = $createLinkNode({
          fields: { linkType: 'custom', url: 'https://example.com', newTab: false, doc: null },
        })
        link.append($createTextNode('Example'))
        $getRoot().append($createParagraphNode().append(link))
      }

      const fromStatic = toMarkdown(setup, NEXTBASE_LINK)
      const fromFactory = toMarkdown(setup, createNextbaseLinkTransformer())

      expect(fromStatic).toBe(fromFactory)
      expect(fromStatic).toBe('[Example](https://example.com)')
    })
  })
})
