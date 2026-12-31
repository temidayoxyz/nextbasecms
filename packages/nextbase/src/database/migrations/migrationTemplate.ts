export const migrationTemplate = `
import {
  MigrateUpArgs,
  MigrateDownArgs,
} from "@nextbasecms/db-mongodb";

export async function up({ nextbase, req }: MigrateUpArgs): Promise<void> {
  // Migration code
};

export async function down({ nextbase, req }: MigrateDownArgs): Promise<void> {
  // Migration code
};
`
