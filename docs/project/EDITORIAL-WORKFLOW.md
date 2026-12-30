# Website starter editorial workflow

Open **Posts** from the sidebar or the command palette. Search by title or slug. The default list shows publication state, authors, categories and dates. To organize posts, create a category with a title and slug, then select it in the post's relationship field. Use the filter controls for related records. Existing saved column preferences can differ from these defaults.

Use **Pages** for structured layouts. The list keeps title, status, slug, publication date and last update together. Confirm the destination slug before publishing. A draft may have an editorial date set manually. The date by itself does not grant public read access.

Search **Media** by filename or alternative text. Review the type, file size and updated date before selecting a file. Add meaningful alternative text and a caption where appropriate. Audio and video in a media block use browser playback controls. Supply a transcript or captions for spoken material. A descriptive label alone does not make spoken content accessible.

Use drafts for unfinished changes. Open preview before publishing and check links, media and layout on narrow and wide screens. Scheduling requires a running jobs worker. When correcting a live document, review the version history before restoring older content.

## Private preview

Set a nonempty `PREVIEW_SECRET` on the server and keep preview links private. The starter checks both the secret and the editor session before enabling draft mode. Only local destinations are accepted. Page and post requests check the active editor again when rendering previews. After sign-out, a previous draft-mode cookie cannot by itself authorize reading unpublished content. Open preview again after signing back in.

## Moving published content

When a published slug changes, the website invalidates both the old and new public paths. Post changes also refresh the list and paginated archives. A homepage with the slug `home` uses the root URL. Add an explicit redirect if visitors should be forwarded from the previous URL. Cache invalidation alone does not create redirects.
