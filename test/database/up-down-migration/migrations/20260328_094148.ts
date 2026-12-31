import type { MigrateDownArgs, MigrateUpArgs } from '@nextbasecms/db-postgres'

import { sql } from '@nextbasecms/db-postgres'

export async function up({ db, nextbase, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "nextbase_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "nextbase_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "nextbase_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "nextbase_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "nextbase_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "nextbase_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nextbase_locked_documents_rels" ADD CONSTRAINT "nextbase_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."nextbase_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nextbase_locked_documents_rels" ADD CONSTRAINT "nextbase_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nextbase_preferences_rels" ADD CONSTRAINT "nextbase_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."nextbase_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nextbase_preferences_rels" ADD CONSTRAINT "nextbase_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "nextbase_kv_key_idx" ON "nextbase_kv" USING btree ("key");
  CREATE INDEX "nextbase_locked_documents_global_slug_idx" ON "nextbase_locked_documents" USING btree ("global_slug");
  CREATE INDEX "nextbase_locked_documents_updated_at_idx" ON "nextbase_locked_documents" USING btree ("updated_at");
  CREATE INDEX "nextbase_locked_documents_created_at_idx" ON "nextbase_locked_documents" USING btree ("created_at");
  CREATE INDEX "nextbase_locked_documents_rels_order_idx" ON "nextbase_locked_documents_rels" USING btree ("order");
  CREATE INDEX "nextbase_locked_documents_rels_parent_idx" ON "nextbase_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "nextbase_locked_documents_rels_path_idx" ON "nextbase_locked_documents_rels" USING btree ("path");
  CREATE INDEX "nextbase_locked_documents_rels_users_id_idx" ON "nextbase_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "nextbase_preferences_key_idx" ON "nextbase_preferences" USING btree ("key");
  CREATE INDEX "nextbase_preferences_updated_at_idx" ON "nextbase_preferences" USING btree ("updated_at");
  CREATE INDEX "nextbase_preferences_created_at_idx" ON "nextbase_preferences" USING btree ("created_at");
  CREATE INDEX "nextbase_preferences_rels_order_idx" ON "nextbase_preferences_rels" USING btree ("order");
  CREATE INDEX "nextbase_preferences_rels_parent_idx" ON "nextbase_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "nextbase_preferences_rels_path_idx" ON "nextbase_preferences_rels" USING btree ("path");
  CREATE INDEX "nextbase_preferences_rels_users_id_idx" ON "nextbase_preferences_rels" USING btree ("users_id");
  CREATE INDEX "nextbase_migrations_updated_at_idx" ON "nextbase_migrations" USING btree ("updated_at");
  CREATE INDEX "nextbase_migrations_created_at_idx" ON "nextbase_migrations" USING btree ("created_at");`)
}

export async function down({ db, nextbase, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "nextbase_kv" CASCADE;
  DROP TABLE "nextbase_locked_documents" CASCADE;
  DROP TABLE "nextbase_locked_documents_rels" CASCADE;
  DROP TABLE "nextbase_preferences" CASCADE;
  DROP TABLE "nextbase_preferences_rels" CASCADE;
  DROP TABLE "nextbase_migrations" CASCADE;`)
}
