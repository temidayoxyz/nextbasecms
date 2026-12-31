'use client'
import { useModal } from '@faceless-ui/modal'
import { formatAdminURL } from 'nextbase/shared'
import * as qs from 'qs-esm'
import React, { useEffect, useState } from 'react'
import { commandPaletteSlug } from '../../../elements/CommandPalette/index.js'
import { Link } from '../../../elements/Link/index.js'
import { useConfig } from '../../../providers/Config/index.js'
import { useTranslation } from '../../../providers/Translation/index.js'
import { useRouter } from '../../../providers/RouterAdapter/index.js'
import { useAuth } from '../../../providers/Auth/index.js'
import { DocumentIcon } from '../../../icons/Document/index.js'
import { ImageStackIcon } from '../../../icons/ImageStack/index.js'
import { PeopleIcon } from '../../../icons/People/index.js'
import { SearchIcon } from '../../../icons/Search/index.js'
import './index.css'

type Post = {
  id: number | string
  title?: string
  updatedAt: string
  _status?: 'draft' | 'published'
  slug?: string
}
type Results = { docs: Post[]; totalDocs: number }
type Data = {
  activity: Results
  drafts?: Results
  published?: Results
  media?: Results
  users?: Results
  pages?: Results
}

export function PublishingDashboard() {
  const router = useRouter()
  const {
    config: {
      routes: { admin, api },
      serverURL,
      collections,
    },
  } = useConfig()
  const { permissions } = useAuth()
  const { t, i18n } = useTranslation()
  const { openModal } = useModal()
  const [days, setDays] = useState(7)
  const [data, setData] = useState<Data>()
  const [error, setError] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [saved, setSaved] = useState<Post>()
  const posts = collections.find((c) => c.slug === 'posts')
  const drafts = Boolean(posts?.versions && posts.versions.drafts)
  const canCreate = permissions?.collections?.posts?.create
  const canRead = permissions?.collections?.posts?.read
  const readMedia = permissions?.collections?.media?.read
  const readUsers = permissions?.collections?.users?.read
  const readPages = permissions?.collections?.pages?.read
  const route = (path: `/${string}`) => formatAdminURL({ adminRoute: admin, path })
  useEffect(() => {
    if (!canRead) return
    const abort = new AbortController()
    async function read(slug: string, limit: number, status?: string): Promise<Results> {
      const query = qs.stringify(
        {
          depth: 0,
          limit,
          sort: '-updatedAt',
          draft: slug === 'posts' && drafts,
          where: status ? { _status: { equals: status } } : undefined,
          select:
            slug === 'posts'
              ? { title: true, updatedAt: true, _status: true, slug: true }
              : { id: true },
        },
        { addQueryPrefix: true },
      )
      const response = await fetch(
        formatAdminURL({ apiRoute: api, serverURL, path: `/${slug}${query}` }),
        { credentials: 'include', signal: abort.signal },
      )
      if (!response.ok) throw Error()
      return response.json()
    }
    setError(false)
    Promise.all([
      read('posts', 100),
      drafts ? read('posts', 4, 'draft') : undefined,
      drafts ? read('posts', 1, 'published') : undefined,
      readMedia ? read('media', 1) : undefined,
      readUsers ? read('users', 1) : undefined,
      readPages ? read('pages', 1) : undefined,
    ])
      .then(([activity, drafts, published, media, users, pages]) => {
        if (!abort.signal.aborted) setData({ activity, drafts, published, media, users, pages })
      })
      .catch(() => {
        if (!abort.signal.aborted) setError(true)
      })
    return () => abort.abort()
  }, [api, serverURL, canRead, readMedia, readUsers, readPages, drafts, refresh])
  async function save(event: React.FormEvent) {
    event.preventDefault()
    const open = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('name') === 'open'
    if (!drafts || !canCreate || saving || !title.trim()) return
    setSaving(true)
    setFailed(false)
    setSaved(undefined)
    try {
      const query = qs.stringify({ draft: true, depth: 0 }, { addQueryPrefix: true })
      const children = content
        .split('\n')
        .map((text) => ({
          type: 'paragraph',
          format: '',
          indent: 0,
          version: 1,
          direction: null,
          children: text
            ? [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }]
            : [],
        }))
      const response = await fetch(
        formatAdminURL({ apiRoute: api, serverURL, path: `/posts${query}` }),
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            _status: 'draft',
            content: {
              root: { type: 'root', format: '', indent: 0, version: 1, direction: null, children },
            },
          }),
        },
      )
      if (!response.ok) throw Error()
      const result = await response.json()
      if (open) {
        router.push(route(`/collections/posts/${result.doc.id}`))
        return
      }
      setSaved(result.doc)
      setRefresh((v) => v + 1)
      setTitle('')
      setContent('')
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }
  const metrics = [
    {
      label: drafts ? t('dashboard:publishedPosts') : t('dashboard:totalPosts'),
      slug: 'posts',
      value: drafts ? data?.published : data?.activity,
      Icon: DocumentIcon,
    },
    ...(drafts
      ? [
          {
            label: t('dashboard:draftPosts'),
            slug: 'posts',
            value: data?.drafts,
            Icon: DocumentIcon,
          },
        ]
      : []),
    ...(readMedia
      ? [
          {
            label: t('dashboard:mediaLibrary'),
            slug: 'media',
            value: data?.media,
            Icon: ImageStackIcon,
          },
        ]
      : []),
    ...(readPages
      ? [{ label: t('dashboard:sitePages'), slug: 'pages', value: data?.pages, Icon: DocumentIcon }]
      : readUsers
        ? [{ label: t('dashboard:siteUsers'), slug: 'users', value: data?.users, Icon: PeopleIcon }]
        : []),
  ]
  const date = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' })
  const now = new Date()
  const bins = Array.from({ length: days === 7 ? 7 : 6 }, (_, i) => {
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    const width = days === 7 ? 1 : days / 6
    start.setDate(start.getDate() + 1 - days + i * width)
    const end = new Date(start)
    end.setDate(end.getDate() + width)
    const count =
      data?.activity.docs.filter(
        (d) => new Date(d.updatedAt) >= start && new Date(d.updatedAt) < end,
      ).length ?? 0
    return {
      label:
        days === 7
          ? start.toLocaleDateString(i18n.language, { weekday: 'short' })
          : date.format(start),
      count,
    }
  })
  const max = Math.max(1, ...bins.map((b) => b.count))
  const rows = (docs: Post[]) =>
    docs.map((doc) => (
      <Link key={doc.id} className="pub-row" href={route(`/collections/posts/${doc.id}`)}>
        <span>
          <strong>{doc.title || t('dashboard:untitledPost')}</strong>
          <small>
            {doc.slug} {date.format(new Date(doc.updatedAt))}
          </small>
        </span>
        {doc._status && (
          <span className="pub-status" data-state={doc._status}>
            {doc._status === 'draft' ? t('version:draft') : t('version:published')}
          </span>
        )}
      </Link>
    ))
  return (
    <main className="publishing">
      <div className="pub-head">
        <h1>{t('general:dashboard')}</h1>
        <button
          className="pub-search"
          aria-label={t('commandPalette:title')}
          onClick={() => openModal(commandPaletteSlug)}
        >
          <SearchIcon />
          <span>{t('dashboard:searchContent')}</span>
        </button>
        {canCreate && (
          <Link className="pub-primary" href={route('/collections/posts/create')}>
            ＋ {t('dashboard:newPost')}
          </Link>
        )}
      </div>
      {error && (
        <div role="alert">
          {t('dashboard:loadError')}{' '}
          <button onClick={() => setRefresh((v) => v + 1)}>{t('dashboard:retryLoad')}</button>
        </div>
      )}
      <div className="pub-layout">
        <div className="pub-metrics">
          {metrics.map(({ label, slug, value, Icon }) => (
            <Link className="pub-panel" href={route(`/collections/${slug}`)} key={label}>
              <span>
                {label}
                <Icon size={16} />
              </span>
              <b>{value?.totalDocs ?? '—'}</b>
            </Link>
          ))}
        </div>
        <section className="pub-panel pub-chart">
          <h2>{t('dashboard:publishingActivity')}</h2>
          <p>
            {t('dashboard:editsByDay')}
            {data && data.activity.totalDocs > 100 ? ' · ' + t('dashboard:latest') : ''}
          </p>
          <div className="pub-range">
            {[7, 30, 90].map((period) => (
              <button
                key={period}
                aria-pressed={days === period}
                aria-label={period + ' ' + t('dashboard:days')}
                onClick={() => setDays(period)}
              >
                {period}
              </button>
            ))}
          </div>
          <div className="pub-bars">
            {bins.map(({ label, count }) => (
              <div key={label}>
                <small>{count}</small>
                <div
                  className="pub-bar"
                  data-peak={count === max}
                  style={{ blockSize: (count / max) * 75 + '%' }}
                />
                <small>{label}</small>
              </div>
            ))}
          </div>
        </section>
        <section className="pub-panel pub-recent">
          <div className="pub-line">
            <h2>{t('dashboard:recentActivity')}</h2>
            <Link href={route('/collections/posts')}>{t('dashboard:viewAllPosts')}</Link>
          </div>
          {data &&
            (data.activity.docs.length ? (
              rows(data.activity.docs.slice(0, 5))
            ) : (
              <p>{t('dashboard:emptyPosts')}</p>
            ))}
        </section>
        {data?.drafts && (
          <section className="pub-panel pub-drafts">
            <h2>{t('dashboard:recentDrafts')}</h2>
            {data.drafts.docs.length ? (
              rows(data.drafts.docs.slice(0, 3))
            ) : (
              <p>{t('dashboard:noDrafts')}</p>
            )}
          </section>
        )}
        {drafts && canCreate && (
          <form className="pub-panel pub-quick" onSubmit={save}>
            <h2>{t('dashboard:quickDraft')}</h2>
            <p>{t('dashboard:quickHint')}</p>
            <label>
              {t('dashboard:draftTitle')}
              <input
                disabled={saving}
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label>
              {t('dashboard:writing')}
              <textarea
                disabled={saving}
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </label>
            {failed && <p role="alert">{t('dashboard:saveError')}</p>}
            <div role="status">
              {saved && (
                <Link href={route(`/collections/posts/${saved.id}`)}>
                  {t('dashboard:saved')} · {saved.title}
                </Link>
              )}
            </div>
            <div className="pub-line">
              {title || content ? (
                <button name="open" disabled={!title.trim() || saving}>
                  {t('dashboard:openEditor')}
                </button>
              ) : (
                <Link
                  href={route(
                    saved ? `/collections/posts/${saved.id}` : '/collections/posts/create',
                  )}
                >
                  {t('dashboard:openEditor')}
                </Link>
              )}
              <button className="pub-primary" disabled={!title.trim() || saving}>
                {t('version:saveDraft')}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  )
}
