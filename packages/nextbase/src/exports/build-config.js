/**
 * Server-only Nextbase packages that can skip development transforms.
 * Packages with client components loaded by the import map must remain bundled.
 * Production bundling preserves tree-shaking and avoids duplicate dependencies.
 */
export const devServerExternalPackages = [
  'nextbase',
  '@nextbasecms/db-mongodb',
  '@nextbasecms/db-postgres',
  '@nextbasecms/db-sqlite',
  '@nextbasecms/db-vercel-postgres',
  '@nextbasecms/db-d1-sqlite',
  '@nextbasecms/drizzle',
  '@nextbasecms/email-nodemailer',
  '@nextbasecms/email-resend',
  '@nextbasecms/graphql',
  '@nextbasecms/kv-redis',
  '@nextbasecms/nextbase-cloud',
  '@nextbasecms/plugin-nested-docs',
  '@nextbasecms/plugin-redirects',
  '@nextbasecms/transformer-sharp',
  '@nextbasecms/translations',
]

/** Third-party packages that both framework adapters externalize in development and production. */
export const serverExternalPackages = [
  // GraphQL requires a single runtime instance across bundled and external packages.
  'graphql',
  'drizzle-kit',
  'drizzle-kit/api',
  'sharp',
  'libsql',
  'require-in-the-middle',
  'json-schema-to-typescript',
  // Bundling pino's thread-stream dependency causes Turbopack build errors.
  'pino',
]
