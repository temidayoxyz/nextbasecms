# Website starter editorial workflow

Open **Posts** from the sidebar or the command palette. Search by title or slug. The default list shows publication state, authors, categories and dates. To organize posts, create a category with a title and slug, then select it in the post's relationship field. Use the filter controls for related records. Existing saved column preferences can differ from these defaults.

Use **Pages** for structured layouts. The list keeps title, status, slug, publication date and last update together. Confirm the destination slug before publishing. A draft may have an editorial date set manually. The date by itself does not grant public read access.

Search **Media** by filename or alternative text. Review the type, file size and updated date before selecting a file. Add meaningful alternative text and a caption where appropriate. Audio and video in a media block use browser playback controls. Supply a transcript or captions for spoken material. A descriptive label alone does not make spoken content accessible.

Use drafts for unfinished changes. Open preview before publishing and check links, media and layout on narrow and wide screens. Scheduling requires a running jobs worker. When correcting a live document, review the version history before restoring older content.

## Private preview

Set a nonempty `PREVIEW_SECRET` on the server and keep preview links private. The starter checks both the secret and the editor session before enabling draft mode. Only local destinations are accepted. Page and post requests check the active editor again when rendering previews. After sign-out, a previous draft-mode cookie cannot by itself authorize reading unpublished content. Open preview again after signing back in.

## Moving published content

When a published slug changes, the website invalidates both the old and new public paths. Post changes also refresh the list and paginated archives. A homepage with the slug `home` uses the root URL. Add an explicit redirect if visitors should be forwarded from the previous URL. Cache invalidation alone does not create redirects.

## Verify a publication schedule

Use a disposable page with a unique slug. Save it as a draft, schedule publication and check the chosen time zone. Confirm that an anonymous visitor cannot read the draft. The jobs runner must process the queue after the selected time. Verify the public page, publication date and sitemap. Schedule unpublication and confirm the page stays public until the job runs. Check the public URL again after the cache refreshes.

If a job fails, check that the scheduling account still exists and can edit the document. Review job status before retrying to avoid duplicate schedules. The repository's `pnpm run check:website` exercises both transitions against SQLite with an in-process worker. It does not configure a hosted scheduler.

## Publishing with Nextbase Editor

The website starter and community preview enable the publishing dashboard with `admin.custom.publishingWorkspace`. Use it with a Posts collection that has a title and Lexical content. The dashboard queries the signed-in user's accessible collections. The activity chart groups the latest 100 posts by last edit date. It does not track visitors.

Choose Quick draft, enter a title and optionally add paragraphs. Save draft keeps you on the dashboard. Open editor saves your text and opens that draft. With empty fields it starts a new post. Draft actions require create access and versioned drafts.

For a rich text field use `editor: nextbaseEditor({ blocks: [Banner, Code, MediaBlock] })` from `@nextbasecms/richtext-lexical` with your registered block definitions. Use `nextbaseEditor()` for the preset alone. Type / for insert commands. Use the outline to jump to a heading or append a new section. Focus mode hides the desktop side panels.

Markdown supports a subset of headings, lists, quotes and inline formatting. The editor checks that the document can round-trip before enabling source edits. Keep working visually for tables, uploads and custom blocks. Cancel or Escape closes the dialog without applying changes. Review the saved draft before publishing.
