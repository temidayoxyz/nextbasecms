const imports = `import { migrateLocalizeStatus } from '@nextbasecms/db-sqlite/migration-utils'`
const upSQL = `   await migrateLocalizeStatus({
        db,
        nextbase,
        req,
        })
`

export { imports, upSQL }
