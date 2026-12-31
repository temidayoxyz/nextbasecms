import type { BuildQueryJoinAliases, DrizzleAdapter } from '@nextbasecms/drizzle'
import type { PostgresAdapter } from '@nextbasecms/db-postgres'
import type { SQLiteAdapter } from '@nextbasecms/db-sqlite'
import type { VercelPostgresAdapter } from '@nextbasecms/db-vercel-postgres'
import type { SQLiteD1Adapter } from '@nextbasecms/db-d1-sqlite'

export type MyAdapter = DrizzleAdapter
export type MyPostgresAdapter = PostgresAdapter
export type MySQLiteAdapter = SQLiteAdapter
