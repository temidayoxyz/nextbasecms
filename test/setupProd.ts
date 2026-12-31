import fs from 'fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export const tgzToPkgNameMap = {
  nextbase: 'nextbase-*',
  '@nextbasecms/admin-bar': 'nextbasecms-admin-bar-*',
  '@nextbasecms/db-mongodb': 'nextbasecms-db-mongodb-*',
  '@nextbasecms/db-postgres': 'nextbasecms-db-postgres-*',
  '@nextbasecms/db-vercel-postgres': 'nextbasecms-db-vercel-postgres-*',
  '@nextbasecms/db-sqlite': 'nextbasecms-db-sqlite-*',
  '@nextbasecms/db-d1-sqlite': 'nextbasecms-db-d1-sqlite-*',
  '@nextbasecms/drizzle': 'nextbasecms-drizzle-*',
  '@nextbasecms/email-nodemailer': 'nextbasecms-email-nodemailer-*',
  '@nextbasecms/email-resend': 'nextbasecms-email-resend-*',
  '@nextbasecms/graphql': 'nextbasecms-graphql-*',
  '@nextbasecms/live-preview': 'nextbasecms-live-preview-*',
  '@nextbasecms/live-preview-react': 'nextbasecms-live-preview-react-*',
  '@nextbasecms/kv-redis': 'nextbasecms-kv-redis-*',
  '@nextbasecms/next': 'nextbasecms-next-*',
  '@nextbasecms/nextbase-cloud': 'nextbasecms-nextbase-cloud-*',
  '@nextbasecms/plugin-cloud-storage': 'nextbasecms-plugin-cloud-storage-*',
  '@nextbasecms/plugin-form-builder': 'nextbasecms-plugin-form-builder-*',
  '@nextbasecms/plugin-ecommerce': 'nextbasecms-plugin-ecommerce-*',
  '@nextbasecms/plugin-import-export': 'nextbasecms-plugin-import-export-*',
  '@nextbasecms/plugin-mcp': 'nextbasecms-plugin-mcp-*',
  '@nextbasecms/plugin-multi-tenant': 'nextbasecms-plugin-multi-tenant-*',
  '@nextbasecms/plugin-nested-docs': 'nextbasecms-plugin-nested-docs-*',
  '@nextbasecms/plugin-redirects': 'nextbasecms-plugin-redirects-*',
  '@nextbasecms/plugin-search': 'nextbasecms-plugin-search-*',
  '@nextbasecms/plugin-sentry': 'nextbasecms-plugin-sentry-*',
  '@nextbasecms/plugin-seo': 'nextbasecms-plugin-seo-*',
  '@nextbasecms/plugin-stripe': 'nextbasecms-plugin-stripe-*',
  '@nextbasecms/richtext-lexical': 'nextbasecms-richtext-lexical-*',
  '@nextbasecms/sdk': 'nextbasecms-sdk-*',
  '@nextbasecms/storage-azure': 'nextbasecms-storage-azure-*',
  '@nextbasecms/storage-gcs': 'nextbasecms-storage-gcs-*',
  '@nextbasecms/storage-r2': 'nextbasecms-storage-r2-*',
  '@nextbasecms/storage-s3': 'nextbasecms-storage-s3-*',
  '@nextbasecms/storage-vercel-blob': 'nextbasecms-storage-vercel-blob-*',
  '@nextbasecms/tanstack-start': 'nextbasecms-tanstack-start-*',
  '@nextbasecms/transformer-sharp': 'nextbasecms-transformer-sharp-*',
  '@nextbasecms/translations': 'nextbasecms-translations-*',
  '@nextbasecms/ui': 'nextbasecms-ui-*',
  'create-nextbase-app': 'create-nextbase-app-*',
}

function findActualTgzName(pattern: string) {
  const packedDir = path.resolve(dirname, 'packed')
  const files = fs.readdirSync(packedDir)
  const matchingFile = files.find((file) => file.startsWith(pattern.replace('*', '')))
  return matchingFile ? `file:packed/${matchingFile}` : null
}

/**
 * This does the following:
 * - installs all packages from test/packed to test/package.json
 */
export function setupProd() {
  const packageJsonString = fs.readFileSync(path.resolve(dirname, 'package.json'), 'utf8')
  const packageJson = JSON.parse(packageJsonString)

  const allDependencies: Record<string, string> = {}
  // Go through all the dependencies and devDependencies, replace the normal package entry with the tgz entry
  for (const key of ['dependencies', 'devDependencies']) {
    const dependencies = packageJson[key]
    if (dependencies) {
      for (const [packageName, _packageVersion] of Object.entries(dependencies)) {
        const tgzPattern = tgzToPkgNameMap[packageName as keyof typeof tgzToPkgNameMap]
        if (tgzPattern) {
          const actualTgzPath = findActualTgzName(tgzPattern)
          if (actualTgzPath) {
            dependencies[packageName] = actualTgzPath
            allDependencies[packageName] = actualTgzPath
          } else {
            console.warn(`Warning: No matching tgz found for ${packageName}`)
          }
        }
      }
    }
  }

  // write out package.json (direct deps now point at local tarballs)
  fs.writeFileSync(path.resolve(dirname, 'package.json'), JSON.stringify(packageJson, null, 2))

  /*
   * Make test/ its own workspace root (no `--ignore-workspace`, which v11 uses to skip this file).
   * Since v11 ignores package.json#pnpm, all config lives here: overrides pin @nextbasecms deps to
   * local tarballs (graphql mirrors the committed baseline), dangerouslyAllowAllBuilds keeps build
   * scripts running, and verifyDepsBeforeRun stops re-installs on later `pnpm run` commands.
   */
  const overrides = { graphql: '16.8.1', ...allDependencies }
  const overrideLines = Object.entries(overrides).map(([name, spec]) => `  '${name}': '${spec}'`)
  const workspaceYaml = `verifyDepsBeforeRun: false\noverrides:\n${overrideLines.join('\n')}\ndangerouslyAllowAllBuilds: true\n`
  fs.writeFileSync(path.resolve(dirname, 'pnpm-workspace.yaml'), workspaceYaml)
}

setupProd()
