const imports = `import { migrateSizesToVariants } from '@nextbasecms/db-mongodb/migration-utils'`
const upSQL = `  await migrateSizesToVariants({ nextbase, req })
`
const downSQL = `  await migrateSizesToVariants({ direction: 'down', nextbase, req })
`

export { downSQL, imports, upSQL }
