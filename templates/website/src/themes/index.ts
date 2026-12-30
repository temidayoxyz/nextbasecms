/** Public presentation presets. Admin tokens and visitor color mode are independent. */
export const siteThemes = {
  journal: { className: 'site-journal' },
  studio: { className: 'site-studio' },
} as const

export type SiteTheme = keyof typeof siteThemes

function isTheme(name: string | undefined): name is SiteTheme {
  return Boolean(name && Object.hasOwn(siteThemes, name))
}

export function resolveSiteTheme({
  draft,
  live = process.env.NEXTBASE_SITE_THEME,
  preview = process.env.NEXTBASE_PREVIEW_THEME,
}: {
  draft: boolean
  live?: string
  preview?: string
}) {
  const active = draft && isTheme(preview) ? preview : live
  return siteThemes[isTheme(active) ? active : 'studio']
}
