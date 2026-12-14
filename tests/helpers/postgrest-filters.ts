/**
 * PostgREST's filters as E0's database stub (./fake-supabase.ts) applies them to a row: `eq`, `neq`, `gt`, `gte`,
 * `lt`, `lte`, `in`, `is` and a negated `is`, on a column or on `<embedded table>.<column>`. As in SQL, a comparison never
 * matches NULL, and a missing column reads as NULL.
 */
import type { Row } from "./db-checks";

export interface Filter {
  /** A column, or `<embedded table>.<column>`. */
  column: string;
  op: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "in" | "is";
  value: unknown;
  /** `.not(…, "is", …)`; the stub records `.not()` with any other operator instead. */
  negate: boolean;
}

export function compare(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b));
}

/** As in SQL, `=`, `<>` and IN never match NULL. A filter given null or undefined is also recorded (./fake-supabase.ts). */
const PREDICATES: Record<Filter["op"], (v: unknown, want: unknown) => boolean> = {
  eq: (v, want) => v != null && v === want,
  is: (v, want) => v === want || (want === null && v === undefined),
  neq: (v, want) => v != null && v !== want,
  in: (v, want) => v != null && Array.isArray(want) && want.includes(v),
  gt: (v, want) => v != null && compare(v, want) > 0,
  gte: (v, want) => v != null && compare(v, want) >= 0,
  lt: (v, want) => v != null && compare(v, want) < 0,
  lte: (v, want) => v != null && compare(v, want) <= 0,
};

/** A column's value, or an embedded row's column's value for `<table>.<column>`. */
function valueAt(row: Row, column: string): unknown {
  const dot = column.indexOf(".");
  if (dot < 0) return row[column];
  const embedded = row[column.slice(0, dot)];
  return embedded && typeof embedded === "object"
    ? (embedded as Row)[column.slice(dot + 1)]
    : undefined;
}

export function matches(row: Row, f: Filter): boolean {
  return PREDICATES[f.op](valueAt(row, f.column), f.value) !== f.negate;
}
