# 0002 · Keep persistence behind the core adapter contract

Accepted for the transformation baseline.

Core operations depend on the database adapter. PostgreSQL and SQLite share Drizzle behavior while MongoDB has its own query implementation. Replacing this boundary with direct SQL in a route or plugin would split validation and access behavior and prevent existing MongoDB projects from upgrading.

Retain all supported adapters. Prioritize SQLite for isolated local verification and PostgreSQL for deployment checks. Use the configured adapter for transactions and pass request context through nested operations. Keep indexes, driver errors and dialect-specific schema changes in the owning adapter.

No schema change is required for identity or plugin ordering. A future schema change must document migration, rollback or restore, and tests against existing documents, relationships and versions. Run transport-level access tests before claiming parity. This decision does not establish that migration or parity tests have passed.
