# Editorial workspace

Use a Nextbase preset in the existing Lexical package. Replacing the engine or adding another editor would introduce a second serialization format and require migrations for links, blocks and uploads. The preset can be removed without rewriting saved JSON. Preserve the simpler default for unrelated rich text fields.

The publishing dashboard and document layout apply to editorial configurations. Show actual content activity where visitor analytics are unavailable. Keep native version controls and permission checks. Source editing must reject unsupported conversions. Do not evaluate user-authored MDX.

Choose PostgreSQL for newly scaffolded production sites. Keep the explicit MongoDB and SQLite options and the isolated SQLite preview. Switching an existing database requires a separate data migration.
