import type { BuildQueryJoinAliases, DrizzleAdapter } from '@nextbasecms/drizzle/types'
import type { PostgresAdapter } from '@nextbasecms/db-postgres/types'
import type { SQLiteAdapter } from '@nextbasecms/db-sqlite/types'
import type { VercelPostgresAdapter } from '@nextbasecms/db-vercel-postgres/types'
import type { SQLiteD1Adapter } from '@nextbasecms/db-d1-sqlite/types'

export type MyAdapter = DrizzleAdapter
export type MyPostgresAdapter = PostgresAdapter
export type MySQLiteAdapter = SQLiteAdapter
