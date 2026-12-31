const imports = `import { migrateLocalizeStatus } from '@nextbasecms/db-mongodb/migration-utils'`
const upSQL = `   await migrateLocalizeStatus({
        nextbase,
        req,
        })
`

export { imports, upSQL }
