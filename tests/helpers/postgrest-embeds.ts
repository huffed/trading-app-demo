/**
 * A select's embeds as E0's database stub (./fake-supabase.ts) reads them. Only `<table>!inner(<columns>)` at the top
 * level of a read's select list is supported, joined through the one foreign key the migrations leave from the base
 * table to the embedded one (./migration-foreign-keys.ts). Every other item with a parenthesis is refused, which the
 * stub records: an alias, a spread, a hint, a join other than `!inner`, a nested embed, a table that no key or several
 * keys refer to (one-to-many included), and any embed on a write's `.select()`.
 */
import { foreignKeys, type ForeignKey } from "./migration-foreign-keys";
import { topLevel } from "./migration-schema";
import type { Row } from "./db-checks";

export interface Embeds {
  /** The key each supported embed is joined through. */
  joins: ForeignKey[];
  /** What is not supported, as the stub records it. */
  refused: string[];
}

let derived: ForeignKey[] | null = null;

/** The migrations' foreign keys, read once. */
export function migrationKeys(): ForeignKey[] {
  derived ??= foreignKeys();
  return derived;
}

/** The embeds of a select list on `table`; `onWrite` when it follows an insert, update or delete. */
export function readEmbeds(
  table: string,
  columns: string,
  onWrite: boolean,
  keys: ForeignKey[] = migrationKeys()
): Embeds {
  const embeds: Embeds = { joins: [], refused: [] };
  for (const item of topLevel(columns).filter((i) => i.includes("("))) {
    const parent = /^(\w+)!inner\([^()]*\)$/.exec(item)?.[1];
    const found = keys.filter((k) => k.table === table && k.parent === parent);
    if (onWrite) embeds.refused.push(`select("${item}"), an embed on a write`);
    else if (!parent) embeds.refused.push(`select("${item}"), not <table>!inner(<columns>)`);
    else if (found.length === 1) embeds.joins.push(found[0]);
    else embeds.refused.push(`select("${item}"), joined by ${String(found.length)} foreign keys`);
  }
  return embeds;
}

/** The row `join` embeds in `row`: none where the key is NULL or refers to no row. */
export function embedded(
  row: Row,
  join: ForeignKey,
  rows: (table: string) => Row[]
): Row | undefined {
  const key = row[join.column];
  return key == null ? undefined : rows(join.parent).find((r) => r[join.parentColumn] === key);
}

/** The row with its embeds under their tables' names, or null where an `!inner` embed has no row. */
export function withEmbeds(
  row: Row,
  joins: ForeignKey[],
  rows: (table: string) => Row[]
): Row | null {
  const view: Row = { ...row };
  for (const join of joins) {
    const other = embedded(row, join, rows);
    if (!other) return null;
    view[join.parent] = other;
  }
  return view;
}
