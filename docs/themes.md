# Public website themes

The website starter renders the same pages, posts, blocks and media with two presentation presets. Studio uses the existing sans serif and rounded surfaces. Journal uses serif headings and prose, a narrower reading measure and square corners. Each supports the visitor's light and dark preference. Admin theme settings remain independent.

Set `NEXTBASE_SITE_THEME=studio` or `journal` in the website environment and restart the server. For a private comparison, set `NEXTBASE_PREVIEW_THEME=journal` and open an authenticated draft preview. The layout only considers the preview setting in Next.js draft mode. An unknown preview falls back to the live choice. Unknown live values fall back to Studio.

Register a preset in [the registry](../templates/website/src/themes/index.ts) and scope its styles to the matching class in the public layout stylesheet. Reuse the existing content renderer. Check headings, tables, captions, keyboard focus, zoom and both color modes. Changing a preset requires no content migration.

## Site identity

Set `NEXT_PUBLIC_SITE_NAME` before building to change the default Nextbase CMS title, accessible logo label and social metadata. Explicit SEO titles take precedence. Replace `public/nextbase.svg`, `public/nextbase-share.png` and the favicon files together for a custom site. Running `node scripts/build-nextbase-brand.mjs` from the repository root restores the starter artwork.
