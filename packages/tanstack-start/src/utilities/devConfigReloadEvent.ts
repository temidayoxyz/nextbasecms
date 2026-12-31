/**
 * Custom Vite HMR event the `nextbase:dev-config-reload` plugin broadcasts when
 * the Nextbase config (or anything it imports) changes on disk.
 *
 * Kept in its own module so the Vite plugin can name the event without pulling
 * in the server runtime — and therefore the whole CMS — when `vite.config.ts` loads.
 */
export const NEXTBASE_CONFIG_CHANGED_EVENT = 'nextbase:config-changed'
