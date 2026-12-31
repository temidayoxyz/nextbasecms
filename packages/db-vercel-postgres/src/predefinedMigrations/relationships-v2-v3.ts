const imports = `import { migratePostgresV2toV3 } from '@nextbasecms/db-postgres/migration-utils'`
const upSQL = `   await migratePostgresV2toV3({
        // enables logging of changes that will be made to the database
        debug: false,
        nextbase,
        req,
        })
`

export { imports, upSQL }
