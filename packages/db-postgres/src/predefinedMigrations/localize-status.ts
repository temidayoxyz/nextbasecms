const imports = `import { migrateLocalizeStatus } from '@nextbasecms/db-postgres/migration-utils'`
const upSQL = `   await migrateLocalizeStatus({
        db,
        nextbase,
        req,
        sql,
        })
`

export { imports, upSQL }
