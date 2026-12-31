'use client'
import type { LexicalEditor } from 'lexical'
import { ListItemNode, ListNode } from '@lexical/list'
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  HEADING,
  QUOTE,
  ORDERED_LIST,
  UNORDERED_LIST,
  BOLD_STAR,
  ITALIC_STAR,
  BOLD_ITALIC_STAR,
  STRIKETHROUGH,
  INLINE_CODE,
} from '@lexical/markdown'
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  HeadingNode,
  QuoteNode,
} from '@lexical/rich-text'
import { useTranslation } from '@nextbasecms/ui'
import {
  $createParagraphNode,
  $getRoot,
  $isElementNode,
  $getNodeByKey,
  createEditor,
  HISTORY_PUSH_TAG,
  UNDO_COMMAND,
  REDO_COMMAND,
} from 'lexical'
import React, { useEffect, useRef, useState } from 'react'
import './workspace.css'

const syntax = [
  HEADING,
  QUOTE,
  ORDERED_LIST,
  UNORDERED_LIST,
  INLINE_CODE,
  BOLD_ITALIC_STAR,
  BOLD_STAR,
  ITALIC_STAR,
  STRIKETHROUGH,
]
function parse(markdown: string) {
  const scratch = createEditor({
    nodes: [HeadingNode, QuoteNode, ListItemNode, ListNode],
    onError(error) {
      throw error
    },
  })
  scratch.update(
    () => {
      $convertFromMarkdownString(markdown, syntax)
    },
    { discrete: true },
  )
  return scratch.getEditorState()
}
function comparable(value: object) {
  return JSON.stringify(value, (key, v) => (key === 'direction' ? undefined : v))
}
type Heading = { key: string; title: string; tag: string }

export function WritingTools({ editor }: { editor: LexicalEditor }) {
  const { t } = useTranslation()
  const [outline, setOutline] = useState<Heading[]>([])
  const [words, setWords] = useState(0)
  const [focus, setFocus] = useState(false)
  const [source, setSource] = useState('')
  const [blocked, setBlocked] = useState(false)
  const [problem, setProblem] = useState(false)
  const [open, setOpen] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width:1024px)').matches,
  )
  const dialog = useRef<HTMLDialogElement>(null)
  const initial = useRef('')
  const baseline = useRef('')
  useEffect(() => {
    const refresh = () =>
      editor.getEditorState().read(() => {
        const root = $getRoot()
        setWords(root.getTextContent().match(/\S+/gu)?.length ?? 0)
        setOutline(
          root
            .getChildren()
            .filter($isHeadingNode)
            .map((node) => ({
              key: node.getKey(),
              title: node.getTextContent(),
              tag: node.getTag(),
            })),
        )
      })
    refresh()
    return editor.registerUpdateListener(({ dirtyElements, dirtyLeaves }) => {
      if (dirtyElements.size || dirtyLeaves.size) refresh()
    })
  }, [editor])
  function inspect() {
    setProblem(false)
    try {
      const current = editor.getEditorState()
      baseline.current = comparable(current.toJSON())
      const markdown = current.read(() => $convertToMarkdownString(syntax))
      initial.current = markdown
      setSource(markdown)
      setBlocked(baseline.current !== comparable(parse(markdown).toJSON()))
    } catch {
      setBlocked(true)
    }
    dialog.current?.showModal()
  }
  function apply() {
    if (source !== initial.current) {
      try {
        if (comparable(editor.getEditorState().toJSON()) !== baseline.current) throw Error()
        const converted = parse(source)
        if (converted.read(() => $convertToMarkdownString(syntax)).trim() !== source.trim())
          throw Error()
        const state = editor.parseEditorState(converted.toJSON())
        editor.setEditorState(state, { tag: HISTORY_PUSH_TAG })
      } catch {
        setProblem(true)
        return
      }
    }
    dialog.current?.close()
    editor.focus()
  }
  function add(kind: string) {
    editor.update(
      () => {
        const block =
          kind === 'heading'
            ? $createHeadingNode('h2')
            : kind === 'quote'
              ? $createQuoteNode()
              : $createParagraphNode()
        $getRoot().append(block)
        block.select()
      },
      { tag: HISTORY_PUSH_TAG },
    )
    editor.focus()
  }
  const panel = (
    <aside className="writer-outline" aria-label={t('dashboard:outline')}>
      <strong>{t('dashboard:outline')}</strong>
      {outline.length === 0 && <small>{t('dashboard:outlineEmpty')}</small>}
      {outline.map((h) => (
        <button
          type="button"
          key={h.key}
          onClick={() => {
            editor.update(() => {
              const node = $getNodeByKey(h.key)
              if ($isElementNode(node)) node.selectStart()
            })
            editor.getElementByKey(h.key)?.scrollIntoView({ block: 'center' })
            editor.focus()
          }}
        >
          <small>{h.tag.toUpperCase()}</small> {h.title || t('dashboard:untitledPost')}
        </button>
      ))}
      <strong>{t('dashboard:addBlock')}</strong>
      <button type="button" onClick={() => add('heading')}>
        ＋ {t('dashboard:insertHeading')}
      </button>
      <button type="button" onClick={() => add('quote')}>
        ＋ {t('dashboard:insertQuote')}
      </button>
      <button type="button" onClick={() => add('paragraph')}>
        ＋ {t('dashboard:insertParagraph')}
      </button>
      <output>
        {words} {t('dashboard:words')} · {Math.ceil(words / 220)} {t('dashboard:reading')}
      </output>
    </aside>
  )
  return (
    <div className="writer-tools" data-focus={focus} data-outline={open}>
      <div className="writer-actions">
        <button
          type="button"
          aria-pressed={open}
          onClick={() => {
            setFocus(false)
            setOpen(!open)
          }}
        >
          {t('dashboard:outline')}
        </button>
        <button
          type="button"
          aria-label={t('dashboard:undo')}
          onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
        >
          ↶
        </button>
        <button
          type="button"
          aria-label={t('dashboard:redo')}
          onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
        >
          ↷
        </button>
        <button type="button" aria-haspopup="dialog" onClick={inspect}>
          {t('dashboard:markdownMode')}
        </button>
        <button type="button" aria-pressed={focus} onClick={() => setFocus(!focus)}>
          {t('dashboard:focusMode')}
        </button>
      </div>
      {open && !focus && panel}
      <dialog
        ref={dialog}
        aria-label={t('dashboard:markdownMode')}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <h2>{t('dashboard:markdownMode')}</h2>
        {(blocked || problem) && <p role="alert">{t('dashboard:sourceNotice')}</p>}
        {!blocked && (
          <textarea
            aria-label={t('dashboard:markdownMode')}
            value={source}
            onChange={(e) => {
              setProblem(false)
              setSource(e.target.value)
            }}
          />
        )}
        <button type="button" onClick={() => dialog.current?.close()}>
          {t('dashboard:discardChanges')}
        </button>
        {!blocked && (
          <button type="button" onClick={apply}>
            {t('dashboard:applyChanges')}
          </button>
        )}
      </dialog>
    </div>
  )
}
