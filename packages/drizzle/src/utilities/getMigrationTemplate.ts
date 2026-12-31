import type { MigrationTemplateArgs } from 'nextbase'

export const indent = (text: string) =>
  text
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n')

export const getMigrationTemplate = ({
  downSQL,
  imports,
  packageName,
  upSQL,
}: MigrationTemplateArgs): string => `import { MigrateUpArgs, MigrateDownArgs, sql } from '${packageName}'
${imports ? `${imports}\n` : ''}
export async function up({ db, nextbase, req }: MigrateUpArgs): Promise<void> {
${indent(upSQL)}
}

export async function down({ db, nextbase, req }: MigrateDownArgs): Promise<void> {
${indent(downSQL)}
}
`
