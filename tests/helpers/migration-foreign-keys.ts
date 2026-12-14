/**
 * The foreign keys supabase/migrations/ leave between public tables, through which E0's database stub joins a select's
 * embeds (./postgrest-embeds.ts) as PostgREST does. Read as ./migration-schema.ts reads its two tables' rules: the
 * migrations in file order, and only the forms they use. Those are a column's REFERENCES <table>(<column>) in CREATE
 * TABLE and in ALTER TABLE's ADD COLUMN, and ALTER TABLE's DROP COLUMN and DROP CONSTRAINT, a key under the name Postgres
 * gives it. A key to another schema (auth.users) is left out: PostgREST does not embed across schemas. Any other
 * statement that could add, drop or move a key throws, naming the migration (a table-level or named FOREIGN KEY, a
 * rename, a DROP TABLE, a drop with CASCADE, one inside a DO block), so a migration the stub cannot follow fails the E0
 * tests instead of going unseen.
 */
import {
  cannot,
  readMigrations,
  statements,
  topLevel,
  type MigrationFile,
} from "./migration-schema";

export interface ForeignKey {
  table: string;
  column: string;
  /** The table and the column the key refers to. */
  parent: string;
  parentColumn: string;
}

interface Schema {
  keys: ForeignKey[];
  /** Each table's name and each column's `<table>.<column>`, as the migrations add them. */
  known: Set<string>;
}

const LITERAL = /'(?:[^']|'')*'/g;
const KEYED = /\b(?:references|foreign key)\b/i;
const CREATE = /^create table (?:if not exists )?(?:public\.)?(\w+) ?\((.*)\)$/i;
const ALTER = /^alter table (?:if exists )?(?:only )?(?:public\.)?(\w+) (.*)$/i;
const ADD_COLUMN = /^add column (if not exists )?(\w+)(.*)$/i;
const DROP_COLUMN = /^drop column (?:if exists )?(\w+)$/i;
const DROP_CONSTRAINT = /^drop constraint (?:if exists )?(\w+)$/i;

/** An ALTER TABLE action that can add, drop or move a key, in a form not read above. */
const MOVES_KEY = /\b(?:references|foreign key)\b|^(?:drop|rename|set schema)\b/i;

/** Any other statement that can, and the kinds that name a key without changing one. */
const NAMES_KEY =
  /\b(?:references|foreign key|rename|drop table|drop schema|drop column|drop constraint)\b|_fkey\b/i;
const IGNORED =
  /^(?:(?:create|alter|drop) (?:index|policy)|comment on|grant|revoke|insert|update|delete|select|with|create (?:or replace )?function)\b/i;

/** Reads one column definition, and its key if it has one. */
function addColumn(schema: Schema, table: string, def: string, where: string): void {
  const bare = def.replace(LITERAL, "''");
  schema.known.add(`${table}.${bare.split(" ")[0]}`);
  if (!KEYED.test(bare)) return;
  const m = /^(\w+) .*?\breferences (?:(\w+)\.)?(\w+) ?\((\w+)\)/i.exec(bare);
  if (!m || /\b(?:constraint|foreign)\b/i.test(bare)) return cannot(where, `"${def}" in ${table}`);
  const [, column, schemaName = "public", parent, parentColumn] = m;
  if (schemaName === "public") schema.keys.push({ table, column, parent, parentColumn });
}

function createTable(schema: Schema, table: string, body: string, where: string): void {
  if (schema.known.has(table)) return cannot(where, `a second CREATE TABLE ${table}`);
  schema.known.add(table);
  for (const entry of topLevel(body)) addColumn(schema, table, entry, where);
}

function dropColumn(schema: Schema, table: string, column: string, where: string): void {
  if (schema.keys.some((k) => k.parent === table && k.parentColumn === column)) {
    return cannot(where, `a drop of ${table}.${column}, which a key refers to`);
  }
  schema.known.delete(`${table}.${column}`);
  schema.keys = schema.keys.filter((k) => k.table !== table || k.column !== column);
}

function dropConstraint(schema: Schema, table: string, name: string): void {
  schema.keys = schema.keys.filter(
    (k) => k.table !== table || name !== `${table}_${k.column}_fkey`
  );
}

function alter(schema: Schema, table: string, action: string, where: string): void {
  const added = ADD_COLUMN.exec(action);
  const column = DROP_COLUMN.exec(action);
  const constraint = DROP_CONSTRAINT.exec(action);
  if (added) {
    const exists = Boolean(added[1]) && schema.known.has(`${table}.${added[2]}`);
    if (!exists) addColumn(schema, table, added[2] + added[3], where);
  } else if (column) {
    dropColumn(schema, table, column[1], where);
  } else if (constraint) {
    dropConstraint(schema, table, constraint[1]);
  } else if (MOVES_KEY.test(action.replace(LITERAL, "''"))) {
    cannot(where, `ALTER TABLE ${table} ${action}`);
  }
}

/** The keys after every migration in `migrations`, in order. */
export function foreignKeys(migrations: MigrationFile[] = readMigrations()): ForeignKey[] {
  const schema: Schema = { keys: [], known: new Set() };
  for (const { file, sql } of migrations) {
    for (const statement of statements(sql)) {
      const created = CREATE.exec(statement);
      const altered = ALTER.exec(statement);
      if (created) createTable(schema, created[1], created[2], file);
      else if (altered) {
        for (const action of topLevel(altered[2])) alter(schema, altered[1], action, file);
      } else if (NAMES_KEY.test(statement) && !IGNORED.test(statement)) {
        cannot(file, `"${statement.slice(0, 200)}"`);
      }
    }
  }
  return schema.keys;
}
