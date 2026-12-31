import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_frontend/')({
  component: HomePage,
  head: () => ({
    meta: [{ title: 'Nextbase CMS on Cloudflare' }],
  }),
})

function HomePage() {
  return (
    <div className="home" data-test="payload-ui-barrel-sentinel">
      <div className="content">
        <picture>
          <source srcSet="/nextbase-app.png" />
          <img
            alt="Nextbase CMS"
            height={65}
            src="/nextbase-app.png"
            width={65}
          />
        </picture>
        <h1>Welcome to your new project.</h1>
        <div className="links">
          <a className="admin" href="/admin" rel="noopener noreferrer" target="_blank">
            Go to admin panel
          </a>
          <a
            className="docs"
            href="https://payloadcms.com/docs"
            rel="noopener noreferrer"
            target="_blank"
          >
            Documentation
          </a>
        </div>
      </div>
      <div className="footer">
        <p>Update this page by editing</p>
        <code className="codeLink">src/app/_frontend/index.tsx</code>
      </div>
    </div>
  )
}
